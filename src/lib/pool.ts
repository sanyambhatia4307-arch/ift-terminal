/** Bounded-concurrency map, so a cold fetch of many symbols does not flood the source. */
export async function mapPool<T, R>(items: T[], limit: number, fn: (x: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let i = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) {
      const at = i++;
      out[at] = await fn(items[at]);
    }
  });
  await Promise.all(workers);
  return out;
}
