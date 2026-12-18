import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * The customer portal shows a person's address, invoices and payment methods
 * and lets them cancel every subscription they hold. A server can change hands
 * through the verify takeover while its row still names the previous owner's
 * Stripe customer, so owning the server must not be enough to open it.
 */

const { queryOne, authorizeGuild, createPortal, listSubs } = vi.hoisted(() => ({
  queryOne: vi.fn(), authorizeGuild: vi.fn(), createPortal: vi.fn(), listSubs: vi.fn(),
}))

vi.mock('@/lib/db', () => ({ queryOne }))
vi.mock('@/lib/dashboardAuth', () => ({ authorizeGuild }))
vi.mock('@/lib/serverLang', () => ({ getPreferredLang: async () => 'en' }))
vi.mock('@/lib/stripe', () => ({
  getStripe: () => ({
    billingPortal: { sessions: { create: createPortal } },
    subscriptions: { list: listSubs },
  }),
}))

import { POST } from '@/app/api/stripe/portal/route'

const GUILD = '123456789012345678'

function open(guild: { stripe_customer_id: string | null; stripe_subscription_id?: string | null }) {
  authorizeGuild.mockResolvedValue({
    ok: true, discordUserId: 'new-owner', guildId: GUILD,
    guild: { guild_id: GUILD, stripe_subscription_id: null, ...guild },
  })
  return POST(new Request('https://www.msk-scripts.de/api/stripe/portal', {
    method: 'POST', body: JSON.stringify({ guildId: GUILD }),
  }))
}

beforeEach(() => {
  vi.resetAllMocks()
  createPortal.mockResolvedValue({ url: 'https://billing.stripe.com/session' })
})

describe('POST /api/stripe/portal', () => {
  it('opens the portal for the person the customer belongs to', async () => {
    queryOne.mockResolvedValue({ discord_user_id: 'new-owner' })
    const res = await open({ stripe_customer_id: 'cus_1' })
    expect(res.status).toBe(200)
    expect(createPortal).toHaveBeenCalledWith(expect.objectContaining({ customer: 'cus_1' }))
  })

  it('refuses the customer of a previous owner, running subscription or not', async () => {
    queryOne.mockResolvedValue({ discord_user_id: 'old-owner' })
    for (const sub of [null, 'sub_1']) {
      const res = await open({ stripe_customer_id: 'cus_old', stripe_subscription_id: sub })
      expect(res.status).toBe(403)
    }
    expect(createPortal).not.toHaveBeenCalled()
  })

  // ticketbot_customers keeps one customer per person, the newest. Someone with
  // an older second customer must still be able to cancel there.
  // Their subscription may have ended long ago, the invoices are still theirs.
  it.each(['sub_1', null])('falls back to the buyer recorded on the customer\'s subscriptions (bound: %s)', async (bound) => {
    queryOne.mockResolvedValue(null)
    const guild = { stripe_customer_id: 'cus_1', stripe_subscription_id: bound }
    listSubs.mockResolvedValue({ data: [{ metadata: { discord_user_id: 'new-owner' } }] })
    expect((await open(guild)).status).toBe(200)
    expect(listSubs).toHaveBeenCalledWith(expect.objectContaining({ customer: 'cus_1', status: 'all' }))

    createPortal.mockClear()
    for (const data of [[{ metadata: { discord_user_id: 'old-owner' } }], [{ metadata: {} }], []]) {
      listSubs.mockResolvedValue({ data })
      expect((await open(guild)).status).toBe(403)
    }
    expect(createPortal).not.toHaveBeenCalled()
  })

  it('still answers 400 when the server never had a customer', async () => {
    expect((await open({ stripe_customer_id: null })).status).toBe(400)
  })
})
