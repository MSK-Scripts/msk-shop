import { queryOne } from '@/lib/db';
import { getStripe } from '@/lib/stripe';

interface BilledGuild {
  stripe_customer_id:     string | null;
  stripe_subscription_id: string | null;
}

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
 * For them the buyer recorded on the subscription itself decides, otherwise they
 * could no longer cancel it here.
 */
export async function isOwnBillingCustomer(guild: BilledGuild, discordUserId: string): Promise<boolean> {
  if (!guild.stripe_customer_id) return false;

  const onFile = await queryOne<{ discord_user_id: string }>(
    'SELECT discord_user_id FROM ticketbot_customers WHERE stripe_customer_id = ?',
    [guild.stripe_customer_id],
  );
  if (onFile) return onFile.discord_user_id === discordUserId;

  if (!guild.stripe_subscription_id) return false;
  const sub        = await getStripe().subscriptions.retrieve(guild.stripe_subscription_id);
  const customerId = typeof sub.customer === 'string' ? sub.customer : sub.customer?.id;
  return customerId === guild.stripe_customer_id && sub.metadata?.discord_user_id === discordUserId;
}
