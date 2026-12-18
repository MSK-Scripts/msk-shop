import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { isActiveSubStatus, isEndedSubStatus } from '@/lib/stripe'
import type Stripe from 'stripe'

/**
 * scripts/stripe-reconcile.js runs as a nightly cron outside Next and carries
 * its own copy of the status rules from lib/stripe.ts. It is run here for real,
 * with Stripe and the database replaced, so the two cannot drift apart.
 */

const GUILD = '123456789012345678'
const STATUSES: Stripe.Subscription.Status[] = [
  'active', 'trialing', 'past_due', 'incomplete', 'canceled', 'unpaid', 'incomplete_expired', 'paused',
]

function run(status: string | null) {
  const out = execFileSync(process.execPath, [
    '-r', join(process.cwd(), 'tests/fixtures/stripeReconcilePreload.js'),
    join(process.cwd(), 'scripts/stripe-reconcile.js'),
  ], {
    encoding: 'utf8',
    env: {
      ...process.env,
      STRIPE_SECRET_KEY: 'sk_test_x',
      STRIPE_PRICE_PREMIUM_PLUS: 'price_hosted',
      RECONCILE_FIXTURE: JSON.stringify({
        subscriptions: status === null ? [] : [{
          id: 'sub_1', status, customer: 'cus_1',
          metadata: { guild_id: GUILD, discord_user_id: '1' },
          items: { data: [{ price: { id: 'price_hosted' }, current_period_end: 1893456000 }] },
        }],
        guilds: [{ guild_id: GUILD, stripe_subscription_id: 'sub_1', is_hosted: 1, custom_domain: null, domain_status: 'none' }],
      }),
    },
  })
  const sql = out.split('\n').filter(l => l.startsWith('SQL ')).map(l => JSON.parse(l.slice(4)) as { sql: string; params: unknown[] })
  return {
    sql,
    granted:    sql.some(s => s.sql.includes('tier = ?')),
    downgraded: sql.some(s => s.sql.includes("tier = 'basic'")),
  }
}

describe('stripe-reconcile.js', () => {
  it.each(STATUSES)('treats %s like lib/stripe.ts does', (status) => {
    const result = run(status)
    expect(result.granted).toBe(isActiveSubStatus(status))
    expect(result.downgraded).toBe(isEndedSubStatus(status))
  })

  it('only mirrors the status of a past_due subscription', () => {
    const { sql } = run('past_due')
    expect(sql).toHaveLength(1)
    expect(sql[0].params).toEqual(['past_due', GUILD, 'sub_1'])
  })

  it('still downgrades a guild whose subscription is gone from Stripe', () => {
    expect(run(null).downgraded).toBe(true)
  })
})
