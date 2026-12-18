import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * Which names a customer may claim for their transcripts.
 *
 * Every name that already points at this server passes the DNS check, so DNS
 * proves nothing about who owns it. Without a check of its own, the form wrote
 * a transcript vhost over a hosted bot's dashboard and took it offline.
 */

const { query, queryOne, authorizeGuild, execFile } = vi.hoisted(() => ({
  query: vi.fn(), queryOne: vi.fn(), authorizeGuild: vi.fn(),
  execFile: vi.fn((...args: unknown[]) => {
    (args.at(-1) as (e: Error | null, out?: unknown) => void)(null, { stdout: '', stderr: '' })
  }),
}))

vi.mock('@/lib/db', () => ({ query, queryOne }))
vi.mock('@/lib/dashboardAuth', () => ({ authorizeGuild }))
vi.mock('@/lib/rateLimit', () => ({ rateLimit: () => true, getClientIp: () => '203.0.113.9' }))
vi.mock('child_process', () => ({ execFile, default: { execFile } }))
vi.mock('dns', () => {
  const promises = { resolve4: async () => ['203.0.113.7'] }
  return { promises, default: { promises } }
})

import { POST as setDomain } from '@/app/api/domain/set/route'
import { POST as validateDomain } from '@/app/api/domain/validate/route'
import { POST as removeDomain } from '@/app/api/domain/remove/route'
import { publishDashboardHost } from '@/lib/dashboardHost'

const GUILD = '123456789012345678'
const BOT_HOST = 'tickets-0123456789ab.msk-scripts.de'

function as(guild: Record<string, unknown> = {}) {
  authorizeGuild.mockResolvedValue({
    ok: true, discordUserId: '1', guildId: GUILD,
    guild: { guild_id: GUILD, tier: 'premium', active: 1, custom_domain: null, domain_status: 'none', ...guild },
  })
}
const req = (body: object) => new Request('https://www.msk-scripts.de/api/domain', { method: 'POST', body: JSON.stringify(body) })

beforeEach(() => {
  vi.clearAllMocks()
  query.mockReset()
  process.env.SERVER_PUBLIC_IP = '203.0.113.7'
  queryOne.mockResolvedValue(null)
})

describe('POST /api/domain/set', () => {
  it.each([BOT_HOST, BOT_HOST.toUpperCase(), 'www.msk-scripts.de', 'msk-scripts.de', 'a.b.msk-scripts.de'])(
    'refuses %s from our own zone', async (domain) => {
      as()
      const res = await setDomain(req({ guildId: GUILD, domain }))
      expect(res.status).toBe(400)
      expect(execFile).not.toHaveBeenCalled()
      expect(query).not.toHaveBeenCalled()
    })

  it('refuses a name in use and leaves the current domain running', async () => {
    as({ custom_domain: 'old.example.com', domain_status: 'active' })
    queryOne.mockResolvedValue({ guild_id: '999999999999999999' })
    const res = await setDomain(req({ guildId: GUILD, domain: 'dash.other.example' }))
    expect(res.status).toBe(409)
    expect(execFile).not.toHaveBeenCalled()
    expect(query).not.toHaveBeenCalled()
  })

  it('asks for transcript domains of others and for dashboards of anyone', async () => {
    as()
    await setDomain(req({ guildId: GUILD, domain: 'tickets.example.com' }))
    const [sql, params] = queryOne.mock.calls[0]
    expect(sql).toMatch(/\(custom_domain = \? AND guild_id <> \?\)\s+OR dashboard_domain = \?/)
    expect(params).toEqual(['tickets.example.com', GUILD, 'tickets.example.com'])
  })

  it('activates a free domain', async () => {
    as()
    const res = await setDomain(req({ guildId: GUILD, domain: 'tickets.example.com' }))
    expect(await res.json()).toMatchObject({ success: true, status: 'active' })
    expect(execFile).toHaveBeenCalledTimes(1)
  })

  const scripts = () => execFile.mock.calls.map(c => (c[1] as string[]).slice(0, 2).map(a => a.split('/').at(-1)))

  it('takes the old domain down only after the new one is up', async () => {
    as({ custom_domain: 'old.example.com', domain_status: 'active' })
    await setDomain(req({ guildId: GUILD, domain: 'new.example.com' }))
    expect(scripts()).toEqual([['vhost-create.sh', 'new.example.com'], ['vhost-delete.sh', 'old.example.com']])
  })

  // Changes of one server wait for each other, so a script that hangs must end.
  it('gives every script call a timeout', async () => {
    as({ custom_domain: 'old.example.com', domain_status: 'active' })
    await setDomain(req({ guildId: GUILD, domain: 'new.example.com' }))
    as({ custom_domain: 'tickets.example.com', domain_status: 'pending_dns' })
    await validateDomain(req({ guildId: GUILD }))
    as({ custom_domain: 'tickets.example.com', domain_status: 'active' })
    await removeDomain(req({ guildId: GUILD }))
    expect(execFile).toHaveBeenCalledTimes(4)
    for (const call of execFile.mock.calls) {
      expect(call[2]).toEqual({ timeout: expect.any(Number) })
    }
  })

  it('takes the old domain down when the new one is saved as pending', async () => {
    process.env.SERVER_PUBLIC_IP = '203.0.113.99'
    as({ custom_domain: 'old.example.com', domain_status: 'active' })
    await setDomain(req({ guildId: GUILD, domain: 'new.example.com' }))
    expect(scripts()).toEqual([['vhost-delete.sh', 'old.example.com']])
    expect(query.mock.calls[0][0]).toContain("'pending_dns'")
  })

  it.each([10, 20, 30])('keeps the old domain when the new one fails with exit code %s', async (code) => {
    as({ custom_domain: 'old.example.com', domain_status: 'active' })
    execFile.mockImplementationOnce((...args: unknown[]) => {
      (args.at(-1) as (e: Error) => void)(Object.assign(new Error('failed'), { code }))
    })
    expect((await setDomain(req({ guildId: GUILD, domain: 'new.example.com' }))).ok).toBe(false)
    expect(scripts()).toEqual([['vhost-create.sh', 'new.example.com']])
    expect(query).not.toHaveBeenCalled()
  })

  // The second request must see what the first one saved, or the first one's
  // cleanup would delete the domain the second one has just put back.
  it('handles two changes of the same server one after the other', async () => {
    const row = { custom_domain: 'old.example.com', domain_status: 'active' }
    authorizeGuild.mockImplementation(async () => ({
      ok: true, discordUserId: '1', guildId: GUILD, guild: { guild_id: GUILD, tier: 'premium', active: 1, ...row },
    }))
    query.mockImplementation(async (_sql: string, [domain]: string[]) => { row.custom_domain = domain })
    let finishCreate = () => {}
    execFile.mockImplementationOnce((...args: unknown[]) => {
      finishCreate = () => (args.at(-1) as (e: null, out: unknown) => void)(null, { stdout: '', stderr: '' })
    })

    const first = setDomain(req({ guildId: GUILD, domain: 'new.example.com' }))
    const second = setDomain(req({ guildId: GUILD, domain: 'old.example.com' }))
    await vi.waitFor(() => expect(execFile).toHaveBeenCalledTimes(1))
    await new Promise(resolve => setTimeout(resolve, 20))
    expect(execFile).toHaveBeenCalledTimes(1)

    finishCreate()
    await Promise.all([first, second])
    expect(scripts()).toEqual([
      ['vhost-create.sh', 'new.example.com'], ['vhost-delete.sh', 'old.example.com'],
      ['vhost-create.sh', 'old.example.com'], ['vhost-delete.sh', 'new.example.com'],
    ])
    expect(row.custom_domain).toBe('old.example.com')
  })

  it('reports a name the web server already serves as taken', async () => {
    as()
    execFile.mockImplementationOnce((...args: unknown[]) => {
      (args.at(-1) as (e: Error) => void)(Object.assign(new Error('exit 30'), { code: 30 }))
    })
    const res = await setDomain(req({ guildId: GUILD, domain: 'cloud.example.org' }))
    expect(res.status).toBe(409)
    expect(query).not.toHaveBeenCalled()
  })
})

describe('POST /api/domain/validate', () => {
  // Names saved before the check existed sit in the table as pending_dns.
  it('does not provision a name from our zone that was saved earlier', async () => {
    as({ custom_domain: BOT_HOST, domain_status: 'pending_dns' })
    expect((await validateDomain(req({ guildId: GUILD }))).status).toBe(400)
    expect(execFile).not.toHaveBeenCalled()
  })

  it('does not provision a name that became a dashboard in the meantime', async () => {
    as({ custom_domain: 'dash.example.com', domain_status: 'pending_dns' })
    queryOne.mockResolvedValue({ guild_id: GUILD })
    expect((await validateDomain(req({ guildId: GUILD }))).status).toBe(409)
    expect(execFile).not.toHaveBeenCalled()
  })

  it('activates a free pending domain', async () => {
    as({ custom_domain: 'tickets.example.com', domain_status: 'pending_dns' })
    expect((await validateDomain(req({ guildId: GUILD }))).status).toBe(200)
    expect(execFile).toHaveBeenCalledTimes(1)
  })
})

describe('publishDashboardHost', () => {
  it('names a host that another site serves as taken', async () => {
    execFile.mockImplementationOnce((...args: unknown[]) => {
      (args.at(-1) as (e: Error) => void)(Object.assign(new Error('exit 30'), { code: 30 }))
    })
    await expect(publishDashboardHost('cloud.example.org', 4100, { certbot: true })).rejects.toMatchObject({ kind: 'taken' })
  })
})
