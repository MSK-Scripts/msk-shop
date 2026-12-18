#!/usr/bin/env node
/**
 * stripe-reconcile.js: keeps ticketbot_guilds in sync with the *current* state
 * of Stripe subscriptions.
 *
 * WHY THIS EXISTS
 * ---------------
 * The Stripe webhook (/api/webhook/stripe) is the primary path and fires on every
 * relevant change (incl. monthly renewals via invoice.payment_succeeded). This
 * script is a SAFETY NET that catches missed/most webhooks by reconciling against
 * the Stripe API (the source of truth):
 *   • Active/trialing subscription → guild tier + expires_at + stripe ids refreshed,
 *                                    customer mapping upserted.
 *   • Past-due subscription → Stripe is still retrying the payment. Only the status
 *                             is mirrored, the guild keeps its tier.
 *   • A guild bound to a subscription that has ended (terminal status or gone from
 *     Stripe) → downgraded to basic, subscription id cleared.
 *
 * It is precise (never a blanket mass-downgrade): a guild is only downgraded when
 * ITS specific subscription id is confirmed ended in the data fetched from
 * Stripe. Any Stripe API failure aborts the run WITHOUT touching the DB.
 *
 * Hosted bots are NOT auto-archived here (that destructive PM2/FS work stays in
 * the webhook), a downgrade of an is_hosted guild is logged loudly instead.
 *
 * DEPLOYMENT (same pattern as cleanup.js)
 * ---------------------------------------
 * Deployed with the repo at /opt/msk-shop/scripts/stripe-reconcile.js. Reads its
 * config from the environment but does NOT load dotenv itself, and it requires
 * mysql2 + stripe, so the cron must source .env.local and point NODE_PATH at the
 * app's node_modules.
 *
 *   0 4 * * * set -a; . /opt/msk-shop/.env.local; set +a; \
 *     NODE_PATH=/opt/msk-shop/node_modules /usr/bin/node \
 *     /opt/msk-shop/scripts/stripe-reconcile.js \
 *     >> /var/log/msk-stripe-reconcile.log 2>&1
 *
 * Required env: STRIPE_SECRET_KEY, STRIPE_PRICE_PREMIUM, STRIPE_PRICE_PREMIUM_PLUS,
 *               STRIPE_PRICE_BUSINESS, plus the three *_YEARLY variants.
 * Flags: --dry-run   log intended changes without writing to the DB.
 */

const mysql         = require('mysql2/promise');
const { execFile }  = require('child_process');
const { promisify } = require('util');
const execFileAsync = promisify(execFile);

const DRY_RUN    = process.argv.includes('--dry-run');
const STRIPE_KEY = process.env.STRIPE_SECRET_KEY;
const PRICE_PREMIUM             = process.env.STRIPE_PRICE_PREMIUM;
const PRICE_PREMIUM_PLUS        = process.env.STRIPE_PRICE_PREMIUM_PLUS;
const PRICE_BUSINESS            = process.env.STRIPE_PRICE_BUSINESS;
const PRICE_PREMIUM_YEARLY      = process.env.STRIPE_PRICE_PREMIUM_YEARLY;
const PRICE_PREMIUM_PLUS_YEARLY = process.env.STRIPE_PRICE_PREMIUM_PLUS_YEARLY;
const PRICE_BUSINESS_YEARLY     = process.env.STRIPE_PRICE_BUSINESS_YEARLY;

/**
 * Map a Stripe price id → internal tier. Hand-written mirror of
 * `resolveTierFromPrice` in lib/stripe.ts, because this cron is plain JS
 * running outside Next and cannot import the module. Same arrangement as
 * BASIC_STORAGE_DAYS in cleanup.js.
 *
 * A new tier or interval has to be added here as well, and missing one is not
 * cosmetic: an unknown price resolves to 'basic', and the upsert below would
 * write that over a guild whose subscription is active and paid. Business was
 * missing from 2026-08-29 until 2026-09-02. The guard in the upsert loop is
 * there so the next omission cannot demote anyone.
 *
 * Both intervals of a tier resolve to the same tier — how often somebody pays
 * says nothing about what they may use.
 */
function resolveTierFromPrice(priceId) {
  if (!priceId) return 'basic';
  const is = (envValue) => Boolean(envValue) && envValue === priceId;
  if (is(PRICE_PREMIUM)      || is(PRICE_PREMIUM_YEARLY))      return 'premium';
  if (is(PRICE_PREMIUM_PLUS) || is(PRICE_PREMIUM_PLUS_YEARLY)) return 'premium_plus';
  if (is(PRICE_BUSINESS)     || is(PRICE_BUSINESS_YEARLY))     return 'business';
  return 'basic';
}

function isActiveStatus(status) {
  return status === 'active' || status === 'trialing';
}

// Mirror of `isEndedSubStatus` in lib/stripe.ts, where the reasons are.
// tests/stripeReconcile.test.ts compares the two for every status.
function isEndedStatus(status) {
  return status === 'canceled' || status === 'unpaid'
      || status === 'incomplete_expired' || status === 'paused';
}

async function main() {
  console.log(`[stripe-reconcile] Starting at ${new Date().toISOString()}${DRY_RUN ? ' (DRY RUN)' : ''}`);

  if (!STRIPE_KEY) {
    console.error('[stripe-reconcile] STRIPE_SECRET_KEY is not set — aborting without DB changes.');
    process.exit(1);
  }

  const stripe = require('stripe')(STRIPE_KEY);

  // 1. Source of truth: fetch ALL subscriptions BEFORE opening the DB so any
  //    Stripe failure means no writes. Build a map subId → details.
  const subsById = new Map();
  try {
    // The list result is itself async-iterable. `autoPagingEach` takes a
    // callback and returns a Promise, so iterating its return value throws
    // on the very first tick and every run since 2026-06-24 died here.
    for await (const sub of stripe.subscriptions.list({ status: 'all', limit: 100 })) {
      const item       = sub.items && sub.items.data && sub.items.data[0];
      const priceId    = item && item.price ? item.price.id : null;
      const periodEnd  = item ? item.current_period_end : null;
      const customerId = typeof sub.customer === 'string' ? sub.customer : (sub.customer && sub.customer.id) || null;
      subsById.set(sub.id, {
        status:        sub.status,
        guildId:       sub.metadata && sub.metadata.guild_id,
        discordUserId: sub.metadata && sub.metadata.discord_user_id,
        tier:          resolveTierFromPrice(priceId),
        periodEnd,
        customerId,
      });
    }
  } catch (err) {
    console.error('[stripe-reconcile] Stripe API error — aborting without DB changes:', err.message ?? err);
    process.exit(1);
  }

  const activeSubs = [...subsById.entries()].filter(([, s]) => isActiveStatus(s.status));
  console.log(`[stripe-reconcile] Stripe reports ${subsById.size} subscription(s), ${activeSubs.length} active/trialing.`);

  const pool = mysql.createPool({
    host:     process.env.DB_HOST     ?? 'localhost',
    port:     Number(process.env.DB_PORT ?? 3306),
    user:     process.env.DB_USER     ?? '',
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME     ?? '',
  });

  let upserted   = 0;
  let downgraded = 0;

  try {
    // 2. Upsert every active/trialing subscription that is bound to a guild.
    for (const [subId, s] of activeSubs) {
      if (!s.guildId) continue;

      // An active subscription resolving to 'basic' means its price id is not
      // one we know, so writing that tier would demote a paying customer on the
      // strength of a mapping failure. Skip and say so. Downgrading belongs to
      // phase 3, and only for subscriptions that really stopped being active.
      if (s.tier === 'basic') {
        console.warn(`[stripe-reconcile] ⚠ sub ${subId} (guild ${s.guildId}, ${s.status}) has an unknown price id, skipping. Check STRIPE_PRICE_* and resolveTierFromPrice.`);
        continue;
      }

      const expiresAt = s.periodEnd ? new Date(s.periodEnd * 1000) : null;

      if (DRY_RUN) {
        console.log(`[stripe-reconcile] would set guild ${s.guildId} → ${s.tier} (sub ${subId}, ${s.status})`);
      } else {
        if (s.discordUserId && s.customerId) {
          await pool.execute(
            `INSERT INTO ticketbot_customers (discord_user_id, stripe_customer_id, trial_used)
             VALUES (?, ?, 1)
             ON DUPLICATE KEY UPDATE stripe_customer_id = VALUES(stripe_customer_id), trial_used = 1`,
            [s.discordUserId, s.customerId],
          );
        }
        await pool.execute(
          `UPDATE ticketbot_guilds
              SET tier = ?, active = TRUE, expires_at = ?,
                  stripe_subscription_id = ?, stripe_customer_id = ?,
                  stripe_status = ?
            WHERE guild_id = ?`,
          // stripe_status is carried here too. If a lost webhook left it at
          // 'trialing' after the trial had converted, the dashboard would keep
          // asking a paying customer for a payment method they long added.
          [s.tier, expiresAt, subId, s.customerId, s.status, s.guildId],
        );
      }
      upserted++;
    }

    // 3. Downgrade guilds bound to a subscription that has ended.
    //    Precise per-subscription check → never a blanket mass-downgrade.
    const [boundGuilds] = await pool.execute(
      `SELECT guild_id, stripe_subscription_id, is_hosted, custom_domain, domain_status
         FROM ticketbot_guilds
        WHERE stripe_subscription_id IS NOT NULL AND tier <> 'basic'`,
    );

    for (const row of boundGuilds) {
      const subId = row.stripe_subscription_id;
      const sub   = subsById.get(subId);
      if (sub && isActiveStatus(sub.status)) continue; // still paying; leave alone
      if (sub && !isEndedStatus(sub.status)) {
        // Payment open, retries running: mirror the status, keep the tier.
        if (DRY_RUN) {
          console.log(`[stripe-reconcile] would keep guild ${row.guild_id} (sub ${subId} ${sub.status})`);
        } else {
          await pool.execute(
            'UPDATE ticketbot_guilds SET stripe_status = ? WHERE guild_id = ? AND stripe_subscription_id = ?',
            [sub.status, row.guild_id, subId],
          );
        }
        continue;
      }

      if (DRY_RUN) {
        console.log(`[stripe-reconcile] would downgrade guild ${row.guild_id} → basic (sub ${subId} ${sub ? sub.status : 'missing'})`);
      } else {
        await pool.execute(
          `UPDATE ticketbot_guilds
              SET tier = 'basic', expires_at = NULL, stripe_subscription_id = NULL,
                  stripe_status = NULL, trial_reminder_sent_at = NULL
            WHERE guild_id = ?`,
          [row.guild_id],
        );
        // Reclaim the premium-only custom domain: tear down the active vhost and
        // demote status to pending_dns (keep custom_domain for a later re-sub;
        // the /api/domain/validate tier gate blocks re-activation while basic).
        if (row.domain_status === 'active' && row.custom_domain) {
          try {
            await execFileAsync('/opt/msk-shop/scripts/vhost-delete.sh', [row.custom_domain]);
            console.log(`[stripe-reconcile] Tore down custom domain vhost for guild ${row.guild_id} (${row.custom_domain})`);
          } catch (err) {
            console.error(`[stripe-reconcile] vhost teardown failed for guild ${row.guild_id}:`, err.message ?? err);
          }
          await pool.execute(
            `UPDATE ticketbot_guilds SET domain_status = 'pending_dns' WHERE guild_id = ?`,
            [row.guild_id],
          );
        }
      }
      downgraded++;
      console.log(`[stripe-reconcile] Downgraded guild ${row.guild_id} → basic (sub ${subId} ${sub ? sub.status : 'missing'}).`);

      if (row.is_hosted) {
        console.warn(`[stripe-reconcile] ⚠ guild ${row.guild_id} still HOSTED after downgrade — archive it manually or via the webhook.`);
      }
    }
  } finally {
    await pool.end();
  }

  console.log(`[stripe-reconcile] Done. Active upserted: ${upserted}, Downgraded: ${downgraded}${DRY_RUN ? ' (DRY RUN — no writes)' : ''}`);
}

main().catch(err => {
  console.error('[stripe-reconcile] Fatal error:', err.message ?? err);
  process.exit(1);
});
