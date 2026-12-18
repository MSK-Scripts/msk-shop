import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

/**
 * Replacing the domain in front of a hosted bot's dashboard. The old domain has
 * to keep working until the new one does, and a name that belongs to another
 * site of this server must not end up in our table.
 */

const { query, queryOne, authorizeGuild, publish, unpublish, patchBotEnv, resolve4 } = vi.hoisted(() => ({
  query: vi.fn(), queryOne: vi.fn(), authorizeGuild: vi.fn(), publish: vi.fn(), unpublish: vi.fn(),
  patchBotEnv: vi.fn(), resolve4: vi.fn(),
}))

vi.mock('@/lib/db', () => ({ query, queryOne }))
vi.mock('@/lib/dashboardAuth', () => ({ authorizeGuild }))
vi.mock('@/lib/rateLimit', () => ({ rateLimit: () => true, getClientIp: () => '203.0.113.9' }))
vi.mock('@/lib/botEnv', () => ({ patchBotEnv }))
vi.mock('@/lib/dashboardHost', async (original) => ({
  ...(await original<typeof import('@/lib/dashboardHost')>()),
  publishDashboardHost: publish, unpublishDashboardHost: unpublish,
}))
vi.mock('child_process', () => {
  const run = (...args: unknown[]) => (args.at(-1) as (e: null, out: unknown) => void)(null, { stdout: '', stderr: '' })
  return { exec: run, execFile: run, default: { exec: run, execFile: run } }
})
vi.mock('dns', () => ({ promises: { resolve4 }, default: { promises: { resolve4 } } }))

import { POST } from '@/app/api/bot-hosting/domain/route'
import { DashboardHostError } from '@/lib/dashboardHost'

const GUILD = '123456789012345678'
const OLD = 'old.example.com'
const NEW = 'new.example.com'

function save(dashboard: { dashboard_domain: string | null; dashboard_domain_status: string; dashboard_host: string }) {
  authorizeGuild.mockResolvedValue({
    ok: true, discordUserId: '1', guildId: GUILD,
    guild: { guild_id: GUILD, tier: 'business', active: 1, is_hosted: 1, bot_port: 4100, ...dashboard },
  })
  return POST(new NextRequest(`https://www.msk-scripts.de/api/bot-hosting/domain?guildId=${GUILD}`, {
    method: 'POST', body: JSON.stringify({ domain: NEW }),
  }))
}
const HOST = 'tickets-0123456789ab.msk-scripts.de'
const active = { dashboard_domain: OLD, dashboard_domain_status: 'active', dashboard_host: HOST }
const none = { dashboard_domain: null, dashboard_domain_status: 'none', dashboard_host: HOST }

beforeEach(() => {
  vi.resetAllMocks()
  process.env.SERVER_PUBLIC_IP = '203.0.113.7'
  resolve4.mockResolvedValue(['203.0.113.7'])
  queryOne.mockResolvedValue(null)
  patchBotEnv.mockResolvedValue([])
})

describe('POST /api/bot-hosting/domain', () => {
  it('takes the old domain down after the new one is saved', async () => {
    expect((await save(active)).status).toBe(200)
    expect(unpublish.mock.calls).toEqual([[OLD]])
    expect(query.mock.invocationCallOrder[0]).toBeLessThan(unpublish.mock.invocationCallOrder[0])
  })

  it('takes the old domain down when the new one waits for DNS', async () => {
    resolve4.mockResolvedValue(['198.51.100.1'])
    expect(await (await save(active)).json()).toMatchObject({ status: 'pending_dns', domain: NEW })
    expect(query).toHaveBeenCalledTimes(1)
    expect(unpublish.mock.calls).toEqual([[OLD]])
    // The login redirect is built from this address, so it must not name a dead domain.
    expect(patchBotEnv.mock.calls).toEqual([[GUILD, { DASHBOARD_PUBLIC_URL: `https://${HOST}` }]])
  })

  it('changes nothing when the new name belongs to another site', async () => {
    for (const row of [active, none]) {
      publish.mockRejectedValue(new DashboardHostError('taken', 'taken'))
      const res = await save(row)
      expect(res.status).toBe(409)
      expect(await res.json()).toEqual({ error: 'domain_taken' })
    }
    expect(query).not.toHaveBeenCalled()
    expect(unpublish).not.toHaveBeenCalled()
  })

  it('keeps the old domain and points the bot back at it when activation fails', async () => {
    patchBotEnv.mockRejectedValueOnce(new Error('.env not writable'))
    expect((await save(active)).status).toBe(500)
    expect(query).not.toHaveBeenCalled()
    expect(unpublish.mock.calls).toEqual([[NEW]])
    expect(patchBotEnv).toHaveBeenLastCalledWith(GUILD, { DASHBOARD_PUBLIC_URL: `https://${OLD}` })
  })

  it('still remembers a first domain whose certificate failed, for the next try', async () => {
    publish.mockRejectedValue(new DashboardHostError('ssl', 'ssl'))
    expect(await (await save(none)).json()).toEqual({ error: 'ssl_failed' })
    expect(query.mock.calls[0][0]).toContain("'pending_dns'")
    expect(query.mock.calls[0][1]).toEqual([NEW, GUILD])
  })
})
