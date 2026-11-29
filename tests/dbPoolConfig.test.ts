import { beforeEach, describe, expect, it, vi } from 'vitest'

// MariaDB caps prepared statements server-wide (max_prepared_stmt_count,
// 16382 here), shared by every app on the server. mysql2 keeps up to 16000
// per connection unless told otherwise, and every distinct SQL text is a new
// statement: the gallery's `LIMIT n OFFSET m` alone made one per page. A crawl
// over the gallery pages from 21 to 24 Nov 2026 filled the server's limit and
// broke every database client until MariaDB restarted. Each pool therefore has to
// bound its cache so that pool size times cache size stays small.

const createPool = vi.fn((config: Record<string, unknown>) => ({ config }))

vi.mock('mysql2/promise', () => ({
  default: { createPool },
  createPool,
}))

// Budget for this whole process across both pools. Leaves the rest of the
// server's 16382 to the bots, the FiveM servers and the other web apps.
const PROCESS_BUDGET = 2_000

function poolBudget(config: Record<string, unknown>): number {
  const perConnection = Number(config.maxPreparedStatements ?? 16_000)
  const connections   = Number(config.connectionLimit ?? 10)
  return perConnection * connections
}

describe('database pools bound their prepared-statement cache', () => {
  beforeEach(() => {
    vi.resetModules()
    createPool.mockClear()
  })

  it('caps the statement cache of the shop and the giveaway pool', async () => {
    const { getPool } = await import('@/lib/db')
    const { getGiveawayPool } = await import('@/lib/giveawayDb')
    getPool()
    getGiveawayPool()

    expect(createPool).toHaveBeenCalledTimes(2)
    const configs = createPool.mock.calls.map(([config]) => config)
    for (const config of configs) {
      expect(config.maxPreparedStatements).toBeTypeOf('number')
    }
    const total = configs.reduce((sum, config) => sum + poolBudget(config), 0)
    expect(total).toBeLessThanOrEqual(PROCESS_BUDGET)
  })
})
