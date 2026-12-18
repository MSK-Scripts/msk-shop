import { queryOne } from '@/lib/db';
import { getStripe } from '@/lib/stripe';

/**
 * Whether the Stripe customer stored on a guild is this person.
 *
 * Owning the guild does not answer that. The verify takeover
 * (app/api/verify/complete) hands a server to a new admin and leaves the stripe_*
 * columns alone, so that a running subscription survives, and the customer id
 * even outlives the subscription. A Stripe customer is a person, not a server:
 * their portal shows address, invoices and payment methods, and it can cancel
 * the subscriptions of all their servers.
 *
 * `ticketbot_customers` is asked first. It keeps one customer per person, the
 * newest, so somebody who ended up with two is not on file with the older one.
 * For them the buyer recorded on that customer's subscriptions decides, ended
 * ones included: the invoices stay theirs after the last one is over.
 */
export async function isOwnBillingCustomer(customerId: string, discordUserId: string): Promise<boolean> {
  const onFile = await queryOne<{ discord_user_id: string }>(
    'SELECT discord_user_id FROM ticketbot_customers WHERE stripe_customer_id = ?',
    [customerId],
  );
  if (onFile) return onFile.discord_user_id === discordUserId;

  const subs = await getStripe().subscriptions.list({ customer: customerId, status: 'all', limit: 100 });
  return subs.data.some(sub => sub.metadata?.discord_user_id === discordUserId);
}
