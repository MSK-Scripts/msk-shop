/**
 * Prepared statements each pooled connection keeps open. mysql2 defaults to
 * 16000, while MariaDB allows only max_prepared_stmt_count (16382) for the
 * whole server, shared with every other app on it. Each distinct SQL text is
 * its own statement (an inline `LIMIT n OFFSET m` makes one per page), so with
 * the default a crawl over enough pages filled the server's limit and every
 * client failed with ER_MAX_PREPARED_STMT_COUNT_REACHED. mysql2 closes the
 * least recently used statement once this many are open.
 *
 * Kept apart from `lib/db.ts` so the giveaway pool can use it without counting
 * as a shop-database module in tests/routeGuards.test.ts.
 */
export const MAX_PREPARED_STATEMENTS = 128;
