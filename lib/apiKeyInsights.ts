import type { Tier } from '@/lib/tiers'

/**
 * What the admin's API key table says about a key beyond its tier: how it is
 * paid for, and which keys the filters above the table pick out.
 *
 * Pure logic without database access, so the route can compute the billing
 * state and the table can filter on it, and both can be tested without either.
 */

/**
 * How a key is paid for.
 *
 *   free      Basic, no subscription
 *   trial     a subscription in its trial period
 *   paid      a subscription that is paid for
 *   past_due  a subscription whose last payment failed
 *   manual    a paid tier with no subscription behind it: a giveaway or
 *             sponsored key, or a tier set by hand in this dashboard
 *
 * The tier alone cannot tell these apart. A Premium key may be a paying
 * customer, a running trial that ends without a card, or a giveaway prize.
 */
export type BillingState = 'free' | 'trial' | 'paid' | 'past_due' | 'manual'

export function billingState(key: { tier: Tier; hasSubscription: boolean; stripeStatus: string | null }): BillingState {
  if (key.hasSubscription) {
    // The webhook only stores subscriptions it considers live, and downgrades
    // (clearing the subscription) on everything else. A status it stored that
    // is neither of the two below is therefore treated as paid.
    if (key.stripeStatus === 'trialing') return 'trial'
    if (key.stripeStatus === 'past_due' || key.stripeStatus === 'unpaid') return 'past_due'
    return 'paid'
  }
  return key.tier === 'basic' ? 'free' : 'manual'
}

/**
 * How long a paid tier set by hand in the admin stays before the key goes back
 * to Basic: for good, or a number of months counted from saving.
 *
 * Nothing new runs the downgrade. The daily cleanup already sets every key
 * without a Stripe subscription back to Basic once `expires_at` has passed
 * (scripts/cleanup.js), so a duration is nothing but that date.
 */
export const TIER_DURATIONS = ['permanent', 1, 3, 6, 12, 24] as const
export type TierDuration = (typeof TIER_DURATIONS)[number]

export function isTierDuration(value: unknown): value is TierDuration {
  return (TIER_DURATIONS as readonly unknown[]).includes(value)
}

export type AccessState = 'ok' | 'grace' | 'revoked'

export const API_KEY_FILTERS = ['all', 'paid', 'trial', 'past_due', 'manual', 'access', 'unused'] as const
export type ApiKeyFilter = (typeof API_KEY_FILTERS)[number]

export interface FilterableKey {
  billing: BillingState
  access: AccessState
  transcriptCount: number
}

/**
 * Whether a key belongs under a filter.
 *
 * `unused` means no transcript is stored right now. Transcripts expire with
 * the tier's retention (30 days on Basic), so on a Basic key it says "none in
 * the last 30 days", not "never used".
 */
export function matchesFilter(key: FilterableKey, filter: ApiKeyFilter): boolean {
  switch (filter) {
    case 'all':      return true
    case 'access':   return key.access !== 'ok'
    case 'unused':   return key.transcriptCount === 0
    default:         return key.billing === filter
  }
}
