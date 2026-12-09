import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest'
import { adminReq, staticCtx } from './helpers'

vi.mock('@/lib/db', () => ({ query: vi.fn(), queryOne: vi.fn() }))

import { query, queryOne } from '@/lib/db'
import { GET } from '@/app/api/admin/api-keys/route'
import { GET as GET_DETAIL } from '@/app/api/admin/api-keys/[guildId]/route'

const mQuery    = query    as unknown as ReturnType<typeof vi.fn>
const mQueryOne = queryOne as unknown as ReturnType<typeof vi.fn>

const row = (guild_id: string, created_at: string) => ({
  guild_id, guild_name: `Guild ${guild_id}`, api_key: `key-${guild_id}`,
  tier: 'basic', custom_domain: null, domain_status: 'none',
  is_hosted: 0, active: 1, created_at, expires_at: null,
})

beforeAll(() => { process.env.SESSION_SECRET = 'test-secret' })

beforeEach(() => {
  mQuery.mockReset()
  mQueryOne.mockReset()
  mQueryOne.mockImplementation(async (sql: string) =>
    sql.includes('display_name')
      ? { discord_user_id: '1', display_name: null, is_owner: 1, permissions: '[]', active: 1 }
      : { is_owner: 1 })
})

async function keys() {
  const res = await GET(adminReq('/api/admin/api-keys'), staticCtx)
  expect(res.status).toBe(200)
  return (await res.json()).keys
}

describe('api-keys listing', () => {
  it('carries the registration date, which the table now shows', async () => {
    mQuery.mockResolvedValue([row('1', '2026-08-28T19:26:41.000Z')])
    expect((await keys())[0].createdAt).toBe('2026-08-28T19:26:41.000Z')
  })

  /**
   * The tab states "newest registration first" in plain text, so the order is
   * a promise to the reader and not an incidental detail of the query. The
   * client does not re-sort; it renders what arrives.
   */
  it('asks the database for newest first', async () => {
    mQuery.mockResolvedValue([])
    await keys()
    expect(String(mQuery.mock.calls[0][0])).toMatch(/ORDER BY\s+created_at DESC/)
  })

  it('preserves the order it was given', async () => {
    mQuery.mockResolvedValue([
      row('newest', '2026-08-28T10:00:00.000Z'),
      row('middle', '2026-05-01T10:00:00.000Z'),
      row('oldest', '2024-08-01T10:00:00.000Z'),
    ])
    expect((await keys()).map((k: { guildId: string }) => k.guildId)).toEqual(['newest', 'middle', 'oldest'])
  })
})

describe('api-keys listing, billing and usage', () => {
  it('says how a key is paid for without handing out Stripe ids', async () => {
    mQuery.mockResolvedValue([{
      ...row('1', '2026-08-28T19:26:41.000Z'),
      tier: 'premium', has_subscription: 1, stripe_status: 'trialing',
      stripe_subscription_id: 'sub_secret', stripe_customer_id: 'cus_secret',
      transcript_count: 4, last_transcript_at: '2026-12-01T10:00:00.000Z',
    }])
    const [key] = await keys()
    expect(key.billing).toBe('trial')
    expect(key.transcriptCount).toBe(4)
    expect(JSON.stringify(key)).not.toMatch(/sub_secret|cus_secret/)
  })

  it('marks lost Discord rights with the end of the grace period', async () => {
    const lost = new Date(Date.now() - 2 * 86_400_000)
    mQuery.mockResolvedValue([{ ...row('1', '2026-08-28T19:26:41.000Z'), access_lost_at: lost }])
    const [key] = await keys()
    expect(key.access).toBe('grace')
    expect(Date.parse(key.accessGraceEnds)).toBe(lost.getTime() + 14 * 86_400_000)
  })
})

describe('api-key detail', () => {
  const GUILD = '123456789012345678'
  const detail = (guildId = GUILD) => GET_DETAIL(adminReq(`/api/admin/api-keys/${guildId}`), { params: Promise.resolve({ guildId }) })

  function serve(guild: Record<string, unknown> | null, job: Record<string, unknown> | null = null) {
    mQueryOne.mockImplementation(async (sql: string) => {
      if (sql.includes('display_name')) return { discord_user_id: '1', display_name: null, is_owner: 1, permissions: '[]', active: 1 }
      if (sql.includes('msk_admin_team')) return { is_owner: 1 }
      if (sql.includes('FROM ticketbot_guilds')) return guild
      if (sql.includes('ticketbot_hosting_jobs')) return job
      if (sql.includes('ticketbot_attachments')) return { count: 2, bytes: 2048 }
      return { count: 5, bytes: 1024 }
    })
  }

  it('answers 404 for an unknown key', async () => {
    serve(null)
    expect((await detail()).status).toBe(404)
  })

  it('shows owner, storage and the hosting log masked, and no Stripe ids', async () => {
    serve(
      { guild_id: GUILD, discord_user_id: '42', dpa_accepted_at: null, access_checked_at: null, is_hosted: 1,
        dashboard_host: 'tickets-abc.msk-scripts.de', dashboard_domain: null, dashboard_domain_status: 'none', bot_port: 4100,
        stripe_customer_id: 'cus_secret', stripe_subscription_id: 'sub_secret' },
      { status: 'failed', step: 'start', error: 'login failed for admin@example.org', log: 'from 203.0.113.9', started_at: 'x', updated_at: 'y' },
    )
    const res = await detail()
    expect(res.status).toBe(200)
    const body = (await res.json()).detail
    expect(body.ownerId).toBe('42')
    expect(body.storage).toEqual({ transcripts: 5, transcriptBytes: 1024, attachments: 2, attachmentBytes: 2048 })
    expect(body.hosting.job.error).not.toContain('admin@example.org')
    expect(body.hosting.job.log).not.toContain('203.0.113.9')
    expect(JSON.stringify(body)).not.toMatch(/sub_secret|cus_secret/)
    // The query itself must not ask for them either.
    const guildSql = mQueryOne.mock.calls.map(c => String(c[0])).find(sql => sql.includes('FROM ticketbot_guilds'))
    expect(guildSql).not.toMatch(/stripe/)
  })
})
