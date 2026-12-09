import { describe, expect, it } from 'vitest'
import { API_KEY_FILTERS, billingState, matchesFilter, type FilterableKey } from '@/lib/apiKeyInsights'

describe('billingState', () => {
  it('calls a Basic key without a subscription free', () => {
    expect(billingState({ tier: 'basic', hasSubscription: false, stripeStatus: null })).toBe('free')
  })

  it('tells a trial from a paying subscription', () => {
    expect(billingState({ tier: 'premium', hasSubscription: true, stripeStatus: 'trialing' })).toBe('trial')
    expect(billingState({ tier: 'premium', hasSubscription: true, stripeStatus: 'active' })).toBe('paid')
  })

  it('flags a failed payment', () => {
    expect(billingState({ tier: 'business', hasSubscription: true, stripeStatus: 'past_due' })).toBe('past_due')
    expect(billingState({ tier: 'business', hasSubscription: true, stripeStatus: 'unpaid' })).toBe('past_due')
  })

  // A paid tier with nothing behind it is a giveaway, a sponsoring or a manual
  // override. Counting it as paying would overstate the revenue at a glance.
  it('does not count a paid tier without a subscription as paying', () => {
    expect(billingState({ tier: 'premium', hasSubscription: false, stripeStatus: null })).toBe('manual')
    expect(billingState({ tier: 'premium_plus', hasSubscription: false, stripeStatus: 'active' })).toBe('manual')
  })

  it('treats an unknown status on a live subscription as paid', () => {
    expect(billingState({ tier: 'premium', hasSubscription: true, stripeStatus: null })).toBe('paid')
  })
})

describe('matchesFilter', () => {
  const key = (over: Partial<FilterableKey>): FilterableKey => ({ billing: 'free', access: 'ok', transcriptCount: 3, ...over })

  it('shows everything under all', () => {
    expect(matchesFilter(key({}), 'all')).toBe(true)
  })

  it('picks keys by billing state', () => {
    expect(matchesFilter(key({ billing: 'trial' }), 'trial')).toBe(true)
    expect(matchesFilter(key({ billing: 'paid' }), 'trial')).toBe(false)
    expect(matchesFilter(key({ billing: 'manual' }), 'paid')).toBe(false)
  })

  it('lists lost access in grace and revoked alike', () => {
    expect(matchesFilter(key({ access: 'grace' }), 'access')).toBe(true)
    expect(matchesFilter(key({ access: 'revoked' }), 'access')).toBe(true)
    expect(matchesFilter(key({ access: 'ok' }), 'access')).toBe(false)
  })

  it('lists keys without a stored transcript as unused', () => {
    expect(matchesFilter(key({ transcriptCount: 0 }), 'unused')).toBe(true)
    expect(matchesFilter(key({ transcriptCount: 1 }), 'unused')).toBe(false)
  })

  it('has a rule for every filter it offers', () => {
    for (const filter of API_KEY_FILTERS) expect(typeof matchesFilter(key({}), filter)).toBe('boolean')
  })
})
