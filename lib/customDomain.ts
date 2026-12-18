import { execFile }   from 'child_process';
import { promisify }  from 'util';
import { query, queryOne } from '@/lib/db';
import { isInOwnZone } from '@/lib/ionosDns';
import type { ScopedGuildId } from '@/lib/guildScope';

const execFileAsync = promisify(execFile);

/** Upper bounds for the vhost scripts. Creating one waits for certbot. Domain
 *  changes of a guild queue up behind each other, so none may hang forever. */
export const VHOST_CREATE_TIMEOUT = { timeout: 180_000 };
export const VHOST_DELETE_TIMEOUT = { timeout: 60_000 };

export interface DomainProblem { status: number; error: string }

const DOMAIN_TAKEN: DomainProblem = {
  status: 409,
  error:  'This domain is already in use. Please choose another one.',
};

/**
 * Why a guild may not use `domain` for its transcripts, or null if it may.
 *
 * Has to run before anything is provisioned. Every name that points at this
 * server passes the DNS check, including our own sites and the dashboards of
 * hosted bots, and the vhost script would put the transcripts in their place.
 * The same two rules guard dashboard domains in app/api/bot-hosting/domain.
 */
export async function customDomainProblem(domain: string, guildId: string): Promise<DomainProblem | null> {
  if (isInOwnZone(domain)) {
    return { status: 400, error: 'This domain is reserved. Please use a domain of your own.' };
  }
  // One name, one vhost: the guild's own dashboard domain is taken as well.
  const taken = await queryOne<{ guild_id: string }>(
    `SELECT guild_id FROM ticketbot_guilds
      WHERE (custom_domain = ? AND guild_id <> ?)
         OR dashboard_domain = ?
      LIMIT 1`,
    [domain, guildId, domain],
  );
  return taken ? DOMAIN_TAKEN : null;
}

/** Translate an exit code of vhost-create.sh into something to act on. */
export function vhostCreateProblem(err: unknown): DomainProblem {
  const code = (err as { code?: unknown })?.code;
  // 30: another site of this server answers to the name (scripts/vhost-guard.sh).
  if (code === 30) return DOMAIN_TAKEN;
  // 20: certbot could not issue the certificate. 10: Apache refused the config.
  if (code === 20) {
    return {
      status: 500,
      error:  'Could not issue an SSL certificate for this domain. Make sure its A-record points to our server; if it already does, please contact support.',
    };
  }
  return { status: 500, error: 'Failed to configure domain on the server. Please try again.' };
}

/**
 * Tear down a guild's custom domain when it loses its premium entitlement
 * (cancellation / downgrade to basic).
 *
 * - If the domain is currently active, removes the Apache vhost + Let's Encrypt
 *   cert via vhost-delete.sh (best-effort: filesystem/cert errors are logged,
 *   never thrown, so a downgrade never fails on domain teardown).
 * - Demotes domain_status to 'pending_dns' but KEEPS custom_domain, so a customer
 *   who later re-subscribes gets their saved domain back and only has to
 *   re-validate. While the guild is basic, the tier gate in /api/domain/validate
 *   blocks any re-activation, so a non-premium guild can never serve from the
 *   custom domain again on its own.
 *
 * Safe to call for any guild id, no-ops when the guild has no domain configured.
 *
 * Requires a `ScopedGuildId`: the function rips the domain away from someone
 * else's guild if it is given the wrong id. The caller has to prove where the
 * id comes from, see lib/guildScope.ts.
 */
export async function teardownCustomDomain(guildId: ScopedGuildId): Promise<void> {
  const row = await queryOne<{ custom_domain: string | null; domain_status: string }>(
    'SELECT custom_domain, domain_status FROM ticketbot_guilds WHERE guild_id = ?',
    [guildId],
  );
  if (!row?.custom_domain) return;

  if (row.domain_status === 'active') {
    try {
      await execFileAsync('sudo', ['/opt/msk-shop/scripts/vhost-delete.sh', row.custom_domain], VHOST_DELETE_TIMEOUT);
    } catch (err) {
      console.error(`[customDomain] vhost teardown failed for guild ${guildId}:`, err);
    }
  }

  await query(
    `UPDATE ticketbot_guilds SET domain_status = 'pending_dns' WHERE guild_id = ?`,
    [guildId],
  );
}
