import { NextResponse }      from 'next/server';
import { adminRoute }        from '@/lib/adminApi';
import { writeAudit }        from '@/lib/adminAudit';
import { maskPersonalText }  from '@/lib/adminMask';
import { isTierDuration }    from '@/lib/apiKeyInsights';
import { query, queryOne }   from '@/lib/db';
import { isKeyOrigin, type KeyOrigin } from '@/lib/keyClassification';
import { TIER_CONFIG, type Tier }      from '@/lib/tiers';

// Session-/cookie-dependent → never cache.
export const dynamic = 'force-dynamic';

const VALID_TIERS = Object.keys(TIER_CONFIG) as Tier[];

interface DetailRow {
  guild_id:                string;
  discord_user_id:         string | null;
  dpa_accepted_at:         string | null;
  access_checked_at:       string | null;
  is_hosted:               number;
  dashboard_host:          string | null;
  dashboard_domain:        string | null;
  dashboard_domain_status: 'none' | 'pending_dns' | 'active';
  bot_port:                number | null;
}

interface StorageRow { count: number | string; bytes: number | string | null }

interface HostingJobRow {
  status:     'running' | 'failed' | 'done';
  step:       string;
  error:      string | null;
  log:        string | null;
  started_at: string;
  updated_at: string;
}

/**
 * What the detail view of one key shows and the table leaves out: who
 * registered it, the data processing agreement, the storage it takes up and
 * the state of a hosted bot.
 *
 * Deliberately without the Stripe customer and subscription ids. Loaded per
 * key on request instead of with the list, because the hosting log is long
 * and nobody needs it for every row at once.
 */
export const GET = adminRoute<{ guildId: string }>(['api_key.view', 'api_key.change'], async ({ params }) => {
  const guildId = params.guildId;
  if (!/^\d{17,20}$/.test(guildId)) {
    return NextResponse.json({ error: 'Invalid guild id.' }, { status: 400 });
  }

  const guild = await queryOne<DetailRow>(
    `SELECT guild_id, discord_user_id, dpa_accepted_at, access_checked_at, is_hosted,
            dashboard_host, dashboard_domain, dashboard_domain_status, bot_port
       FROM ticketbot_guilds WHERE guild_id = ?`,
    [guildId],
  );
  if (!guild) return NextResponse.json({ error: 'API key not found.' }, { status: 404 });

  const [transcripts, attachments, job] = await Promise.all([
    queryOne<StorageRow>(
      'SELECT COUNT(*) AS count, SUM(file_size_bytes) AS bytes FROM ticketbot_transcripts WHERE guild_id = ?',
      [guildId],
    ),
    queryOne<StorageRow>(
      `SELECT COUNT(*) AS count, SUM(a.file_size_bytes) AS bytes
         FROM ticketbot_attachments a
         JOIN ticketbot_transcripts t ON t.id = a.transcript_id
        WHERE t.guild_id = ?`,
      [guildId],
    ),
    queryOne<HostingJobRow>(
      'SELECT status, step, error, log, started_at, updated_at FROM ticketbot_hosting_jobs WHERE guild_id = ?',
      [guildId],
    ),
  ]);

  const detail = {
    ownerId:         guild.discord_user_id,
    dpaAcceptedAt:   guild.dpa_accepted_at,
    accessCheckedAt: guild.access_checked_at,
    storage: {
      transcripts:     Number(transcripts?.count ?? 0),
      transcriptBytes: Number(transcripts?.bytes ?? 0),
      attachments:     Number(attachments?.count ?? 0),
      attachmentBytes: Number(attachments?.bytes ?? 0),
    },
    hosting: guild.is_hosted === 1 || job ? {
      dashboardHost:         guild.dashboard_host,
      dashboardDomain:       guild.dashboard_domain,
      dashboardDomainStatus: guild.dashboard_domain_status,
      botPort:               guild.bot_port,
      // The log is the one the customer sees on their own hosting page. It may
      // still quote an address from the bot's output, so it leaves masked.
      job: job ? {
        status:    job.status,
        step:      job.step,
        error:     job.error ? maskPersonalText(job.error) : null,
        log:       job.log ? maskPersonalText(job.log) : null,
        startedAt: job.started_at,
        updatedAt: job.updated_at,
      } : null,
    } : null,
  };

  return NextResponse.json({ detail }, { headers: { 'Cache-Control': 'no-store' } });
});

interface ExistingRow {
  tier:                   string;
  stats_excluded:         number;
  key_origin:             KeyOrigin;
  stripe_subscription_id: string | null;
  expires_at:             Date | string | null;
}

/**
 * Change what we record about a ticket bot API key: its tier, how long a paid
 * tier lasts, whether it counts towards the public figures, and how it came
 * about.
 *
 * Every field is optional and only the ones present in the body are touched, so
 * the tier dropdown and the two classification controls can save independently
 * without one of them clearing the others.
 *
 * Only these columns are written. Billing (Stripe) and the daily cleanup's
 * auto-downgrade still run as usual, so a tier set here is a manual override.
 *
 * `duration` sets `expires_at`: 'permanent' clears it, a number of months puts
 * it that far from now. The cleanup sets a key without a subscription back to
 * Basic once that date has passed. A key with a subscription is refused one:
 * Stripe owns its end date and the webhook would overwrite it anyway.
 */
export const PATCH = adminRoute<{ guildId: string }>('api_key.change', async ({ req, member, params }) => {
  const guildId = params.guildId;
  if (!/^\d{17,20}$/.test(guildId)) {
    return NextResponse.json({ error: 'Invalid guild id.' }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  // ── Validate whatever was sent ────────────────────────────────────────────
  const hasTier     = 'tier'          in body;
  const hasExcluded = 'statsExcluded' in body;
  const hasOrigin   = 'keyOrigin'     in body;
  const hasDuration = 'duration'      in body;

  if (!hasTier && !hasExcluded && !hasOrigin && !hasDuration) {
    return NextResponse.json({ error: 'Nothing to change.' }, { status: 400 });
  }
  if (hasTier && (typeof body.tier !== 'string' || !VALID_TIERS.includes(body.tier as Tier))) {
    return NextResponse.json({ error: 'Invalid tier.' }, { status: 400 });
  }
  if (hasExcluded && typeof body.statsExcluded !== 'boolean') {
    return NextResponse.json({ error: 'statsExcluded must be a boolean.' }, { status: 400 });
  }
  if (hasOrigin && !isKeyOrigin(body.keyOrigin)) {
    return NextResponse.json({ error: 'Invalid key origin.' }, { status: 400 });
  }
  if (hasDuration && !isTierDuration(body.duration)) {
    return NextResponse.json({ error: 'Invalid duration.' }, { status: 400 });
  }

  const existing = await queryOne<ExistingRow>(
    `SELECT tier, stats_excluded, key_origin, stripe_subscription_id, expires_at
       FROM ticketbot_guilds WHERE guild_id = ?`,
    [guildId],
  );
  if (!existing) {
    return NextResponse.json({ error: 'API key not found.' }, { status: 404 });
  }

  const nextTier = hasTier ? body.tier as Tier : existing.tier;
  if (hasDuration && nextTier === 'basic') {
    return NextResponse.json({ error: 'A Basic key has no end date.' }, { status: 400 });
  }
  if (hasDuration && existing.stripe_subscription_id) {
    return NextResponse.json({ error: 'This key has a Stripe subscription. Its end date comes from Stripe.' }, { status: 409 });
  }

  // ── Build the update from the fields that actually differ ─────────────────
  //
  // Comparing before writing keeps the audit log meaningful: a save that
  // changes nothing should not produce a row claiming it did. The audit log is
  // the only record of who handed out which sponsored key.
  const sets:   string[] = [];
  const values: unknown[] = [];
  const audits: Array<{ action: string; detail: Record<string, unknown> }> = [];

  if (hasTier && body.tier !== existing.tier) {
    sets.push('tier = ?');
    values.push(body.tier);
    audits.push({ action: 'api_key.change_tier', detail: { from: existing.tier, to: body.tier } });
    // Back to Basic by hand: an end date left behind would mean nothing and
    // still show in the details. Stripe keeps its own on a subscription.
    if (body.tier === 'basic' && !existing.stripe_subscription_id && existing.expires_at) {
      sets.push('expires_at = NULL');
    }
  }

  // "For good" on a key that already has no end date changes nothing and
  // writes no audit row. A number of months always counts from now, so saving
  // it again extends the tier, and that is recorded.
  if (hasDuration && !(body.duration === 'permanent' && !existing.expires_at)) {
    if (body.duration === 'permanent') {
      sets.push('expires_at = NULL');
    } else {
      sets.push('expires_at = DATE_ADD(NOW(), INTERVAL ? MONTH)');
      values.push(body.duration);
    }
    audits.push({ action: 'api_key.change_expiry', detail: { from: existing.expires_at, to: body.duration } });
  }

  const wasExcluded = existing.stats_excluded === 1;
  if (hasExcluded && body.statsExcluded !== wasExcluded) {
    sets.push('stats_excluded = ?');
    values.push(body.statsExcluded ? 1 : 0);
    audits.push({ action: 'api_key.change_stats_excluded', detail: { from: wasExcluded, to: body.statsExcluded } });
  }

  if (hasOrigin && body.keyOrigin !== existing.key_origin) {
    sets.push('key_origin = ?');
    values.push(body.keyOrigin);
    audits.push({ action: 'api_key.change_origin', detail: { from: existing.key_origin, to: body.keyOrigin } });
  }

  if (sets.length > 0) {
    await query(`UPDATE ticketbot_guilds SET ${sets.join(', ')} WHERE guild_id = ?`, [...values, guildId]);
    for (const a of audits) await writeAudit(member.discordUserId, a.action, guildId, a.detail);
  }

  // A manual tier override on a guild with a live Stripe subscription is
  // transient: the next invoice.payment_succeeded webhook or the daily
  // stripe-reconcile run resets the tier from the subscription's price. The
  // two classification columns are ours alone and no sync touches them.
  const warning = hasTier && body.tier !== existing.tier && existing.stripe_subscription_id
    ? 'This guild has an active Stripe subscription. The manual tier will be reverted by the next billing sync. Change the subscription in Stripe for a durable change.'
    : undefined;

  return NextResponse.json({
    success:       true,
    tier:          hasTier     ? body.tier          : existing.tier,
    statsExcluded: hasExcluded ? body.statsExcluded : wasExcluded,
    keyOrigin:     hasOrigin   ? body.keyOrigin     : existing.key_origin,
    warning,
  }, { headers: { 'Cache-Control': 'no-store' } });
});
