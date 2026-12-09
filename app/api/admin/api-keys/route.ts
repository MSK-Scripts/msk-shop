import { NextResponse } from 'next/server';
import { adminRoute }        from '@/lib/adminApi';
import { maskApiKey }        from '@/lib/adminMask';
import { billingState }      from '@/lib/apiKeyInsights';
import { query }             from '@/lib/db';
import { accessGraceEndsAt, accessState } from '@/lib/guildAccess';
import type { KeyOrigin }    from '@/lib/keyClassification';
import type { Tier }         from '@/lib/tiers';

// Session-/cookie-dependent → never cache.
export const dynamic = 'force-dynamic';

interface GuildRow {
  guild_id:      string;
  guild_name:    string | null;
  api_key:       string;
  tier:          Tier;
  custom_domain: string | null;
  domain_status: 'none' | 'pending_dns' | 'active';
  is_hosted:      number;
  active:         number;
  created_at:     string;
  expires_at:     string | null;
  stats_excluded: number;
  key_origin:     KeyOrigin;
  has_subscription: number;
  stripe_status:    string | null;
  access_checked_at: unknown;
  access_lost_at:    unknown;
  transcript_count:   number | string | null;
  last_transcript_at: string | null;
}

// List every ticket bot API key with its guild, tier and custom domain. Visible
// to anyone who can view OR change API keys (adminRoute array = "any of these").
//
// No Stripe ids leave this route, only whether a subscription exists and its
// status: the table needs to tell a trial from a paying customer, not who
// they are at Stripe.
export const GET = adminRoute(['api_key.view', 'api_key.change'], async () => {
  // The transcript figures come from one grouped subquery rather than a
  // correlated one per row; guild_id is indexed. Transcripts expire with the
  // tier's retention, so these are the transcripts stored now, not all ever.
  const rows = await query<GuildRow>(
    `SELECT g.guild_id, guild_name, api_key, tier, custom_domain, domain_status,
            is_hosted, active, created_at, expires_at, stats_excluded, key_origin,
            stripe_subscription_id IS NOT NULL AS has_subscription, stripe_status,
            access_checked_at, access_lost_at,
            t.transcript_count, t.last_transcript_at
       FROM ticketbot_guilds g
       LEFT JOIN (
         SELECT guild_id, COUNT(*) AS transcript_count, MAX(created_at) AS last_transcript_at
           FROM ticketbot_transcripts
          GROUP BY guild_id
       ) t ON t.guild_id = g.guild_id
      ORDER BY created_at DESC`,
  );

  const now = Date.now();
  const keys = rows.map(r => {
    const graceEnds = accessGraceEndsAt(r);
    return {
      guildId:      r.guild_id,
      guildName:    r.guild_name,
      // Shortened here, not in the browser: the full key is a reveal per row
      // (/api/admin/reveal), recorded in the audit log like every other.
      apiKey:       maskApiKey(r.api_key),
      tier:         r.tier,
      customDomain: r.domain_status === 'active' ? r.custom_domain : null,
      domainStatus: r.domain_status,
      isHosted:     r.is_hosted === 1,
      active:       r.active === 1,
      createdAt:    r.created_at,
      expiresAt:    r.expires_at,
      // Classification for the public figures, see lib/keyClassification.ts.
      statsExcluded: r.stats_excluded === 1,
      keyOrigin:     r.key_origin,
      billing: billingState({ tier: r.tier, hasSubscription: Number(r.has_subscription) === 1, stripeStatus: r.stripe_status }),
      // Whether the owner still administers the server on Discord, with the
      // end of the grace period, see lib/guildAccess.ts.
      access:          accessState(r, now),
      accessGraceEnds: graceEnds === null ? null : new Date(graceEnds).toISOString(),
      transcriptCount:  Number(r.transcript_count ?? 0),
      lastTranscriptAt: r.last_transcript_at,
    };
  });

  // Guild names and domains of customers → never let any cache (even a
  // private browser cache on a shared machine) persist it.
  return NextResponse.json({ keys }, { headers: { 'Cache-Control': 'no-store' } });
});
