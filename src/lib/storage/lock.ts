const tails = new Map<string, Promise<unknown>>();

/**
 * Serializes async work per key inside this server process so the revision check and the write
 * of two concurrent saves cannot interleave.
 * @param key - Notebook id.
 * @param work - Async job to run when earlier jobs for the key are done.
 * @returns The job's result.
 */
export function withLock<T>(key: string, work: () => Promise<T>): Promise<T> {
  const previous = tails.get(key) ?? Promise.resolve();
  const run = previous.catch(() => undefined).then(work);
  const tail = run.catch(() => undefined);
  tails.set(key, tail);
  void tail.then(() => {
    if (tails.get(key) === tail) tails.delete(key);
  });
  return run;
}
