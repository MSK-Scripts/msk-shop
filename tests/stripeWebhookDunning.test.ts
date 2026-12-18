import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * A declined renewal is not a cancellation.
 *
 * Stripe moves the subscription to `past_due` on the first failed charge and
 * keeps retrying for about two weeks. The webhook used to treat that like the
 * end of the subscription and tore down the hosted bot, the custom domain and
 * the transcript retention, none of which came back once a retry succeeded.
 */

const { execute, queryOne, archiveHostedBot, teardownCustomDomain, state } = vi.hoisted(() => {
  // `bound` is the subscription the guild row names.
  const state = { event: null as unknown, bound: 'sub_1' as string | null }
  return {
    state,
    execute: vi.fn(async (sql: string, _params?: unknown[]) =>
      /^\s*SELECT/.test(sql) ? [[{ stripe_subscription_id: state.bound }]] : [{ affectedRows: 1 }]),
    queryOne: vi.fn(),
    archiveHostedBot: vi.fn(),
    teardownCustomDomain: vi.fn(),
  }
})

vi.mock('@/lib/db', () => ({
  queryOne,
  withTransaction: async (fn: (conn: unknown) => unknown) => fn({ execute }),
}))
vi.mock('@/lib/hostedBot', () => ({ archiveHostedBot }))
vi.mock('@/lib/customDomain', () => ({ teardownCustomDomain }))
vi.mock('@/lib/stripe', async (original) => ({
  ...(await original<typeof import('@/lib/stripe')>()),
  getStripe: () => ({ webhooks: { constructEventAsync: async () => state.event } }),
}))

import { POST } from '@/app/api/webhook/stripe/route'

const GUILD = '123456789012345678'

async function deliver(status: string, type = 'customer.subscription.updated') {
  state.event = {
    type,
    data: {
      object: {
        id: 'sub_1', status, customer: 'cus_1',
        metadata: { guild_id: GUILD, discord_user_id: '1' },
        items: { data: [{ price: { id: 'price_hosted' }, current_period_end: 1893456000 }] },
      },
    },
  }
  return POST(new Request('https://www.msk-scripts.de/api/webhook/stripe', { method: 'POST', body: '{}' }))
}

const statements = () => execute.mock.calls.map(([sql, params]) => ({ sql: String(sql), params }))

beforeEach(() => {
  vi.clearAllMocks()
  state.bound = 'sub_1'
  process.env.STRIPE_WEBHOOK_SECRET = 'whsec_test'
  process.env.STRIPE_PRICE_PREMIUM_PLUS = 'price_hosted'
})

describe('subscription status in the Stripe webhook', () => {
  it.each(['past_due', 'incomplete'])('takes nothing away while the subscription is %s', async (status) => {
    expect((await deliver(status)).status).toBe(200)
    expect(archiveHostedBot).not.toHaveBeenCalled()
    expect(teardownCustomDomain).not.toHaveBeenCalled()
    for (const { sql } of statements()) {
      expect(sql).not.toMatch(/\btier\b|expires_at|ticketbot_transcripts/)
    }
  })

  it('mirrors past_due only onto the guild this subscription is bound to', async () => {
    await deliver('past_due')
    expect(statements()).toHaveLength(1)
    expect(statements()[0].sql).toMatch(/SET stripe_status = \?\s+WHERE guild_id = \? AND stripe_subscription_id = \?/)
    expect(statements()[0].params).toEqual(['past_due', GUILD, 'sub_1'])
  })

  it.each(['canceled', 'unpaid', 'incomplete_expired', 'paused'])('downgrades once the subscription is %s', async (status) => {
    await deliver(status)
    expect(archiveHostedBot).toHaveBeenCalledWith(GUILD)
    expect(teardownCustomDomain).toHaveBeenCalledWith(GUILD)
    expect(statements().some(s => s.sql.includes("tier = 'basic'"))).toBe(true)
  })

  it('downgrades when the subscription is deleted', async () => {
    await deliver('canceled', 'customer.subscription.deleted')
    expect(archiveHostedBot).toHaveBeenCalledWith(GUILD)
  })

  // Two checkout tabs, or a new subscription bought after the old one went
  // unpaid: the one that ends is not the one that is being paid for.
  it.each(['customer.subscription.updated', 'customer.subscription.deleted'])(
    'leaves the guild alone when another subscription ends (%s)', async (type) => {
      state.bound = 'sub_2'
      expect((await deliver('canceled', type)).status).toBe(200)
      expect(archiveHostedBot).not.toHaveBeenCalled()
      expect(teardownCustomDomain).not.toHaveBeenCalled()
      expect(statements().filter(s => /^\s*UPDATE/.test(s.sql))).toEqual([])
    })

  // The id is cleared in the first attempt. If the teardown after it failed,
  // Stripe delivers again and the rest has to be caught up on.
  it('finishes the teardown on a redelivery', async () => {
    state.bound = null
    await deliver('canceled', 'customer.subscription.deleted')
    expect(archiveHostedBot).toHaveBeenCalledWith(GUILD)
  })

  it('grants the tier when a retry succeeds', async () => {
    await deliver('active')
    expect(archiveHostedBot).not.toHaveBeenCalled()
    const grant = statements().find(s => s.sql.includes('tier = ?'))
    expect(grant?.params).toEqual(['premium_plus', new Date(1893456000 * 1000), 'sub_1', 'cus_1', 'active', GUILD])
  })
})
