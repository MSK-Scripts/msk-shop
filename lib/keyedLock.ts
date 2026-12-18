const tails = new Map<string, Promise<void>>();

/**
 * Run `task` once every earlier task with the same key has finished.
 *
 * For work that reads a row, changes the web server and writes the row back.
 * Two of those interleaved for one guild can delete what the other has just set
 * up. In memory, like lib/rateLimit.ts: the shop runs as a single process.
 */
export async function withLock<T>(key: string, task: () => Promise<T>): Promise<T> {
  const result = (tails.get(key) ?? Promise.resolve()).then(task);
  const tail   = result.then(() => {}, () => {});
  tails.set(key, tail);
  try {
    return await result;
  } finally {
    if (tails.get(key) === tail) tails.delete(key);
  }
}
