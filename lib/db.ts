import mysql from 'mysql2/promise';
import { MAX_PREPARED_STATEMENTS } from '@/lib/dbLimits';

// Singleton pool, reused across all API route invocations in the same process.
let pool: mysql.Pool | null = null;

export function getPool(): mysql.Pool {
  if (!pool) {
    pool = mysql.createPool({
      host:               process.env.DB_HOST     ?? 'localhost',
      port:               Number(process.env.DB_PORT ?? 3306),
      user:               process.env.DB_USER     ?? '',
      password:           process.env.DB_PASSWORD ?? '',
      database:           process.env.DB_NAME     ?? '',
      waitForConnections: true,
      connectionLimit:    10,
      queueLimit:         0,
      maxPreparedStatements: MAX_PREPARED_STATEMENTS,
      timezone:           '+00:00',
    });
  }
  return pool;
}

// Convenience wrapper – executes a parameterised query and returns rows.
export async function query<T = unknown>(sql: string, params?: unknown[]): Promise<T[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [rows] = await getPool().execute(sql, params as any);
  return rows as T[];
}

// Convenience wrapper for single-row lookups.
export async function queryOne<T = unknown>(sql: string, params?: unknown[]): Promise<T | null> {
  const rows = await query<T>(sql, params);
  return rows[0] ?? null;
}

/**
 * Run `fn` inside a single transaction on a dedicated connection. Commits on
 * success, rolls back on any thrown error, and always releases the connection.
 * Use this when multiple writes must succeed or fail atomically.
 */
export async function withTransaction<T>(
  fn: (conn: mysql.PoolConnection) => Promise<T>,
): Promise<T> {
  const conn = await getPool().getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    try { await conn.rollback(); } catch { /* ignore rollback failure */ }
    throw err;
  } finally {
    conn.release();
  }
}
