/**
 * In-memory TTL cache with stale-while-revalidate semantics.
 * All upstream data sources are accessed through this so the app
 * never hammers NSE/Yahoo and never blocks the UI on a slow refresh.
 */

interface Entry<T> {
  value: T;
  freshUntil: number;
  staleUntil: number;
  refreshing: boolean;
}

const store = new Map<string, Entry<unknown>>();
const running = new Map<string, Promise<unknown>>();

/** The time can depend on the answer, so that an incomplete one is asked for again sooner. */
export async function cached<T>(
  key: string,
  ttl: number | ((value: T) => number),
  fetcher: () => Promise<T>,
  staleFactor = 20
): Promise<T> {
  const now = Date.now();
  const entry = store.get(key) as Entry<T> | undefined;
  const keep = (value: T) => {
    const at = Date.now();
    const ttlMs = typeof ttl === "number" ? ttl : ttl(value);
    store.set(key, { value, freshUntil: at + ttlMs, staleUntil: at + ttlMs * staleFactor, refreshing: false });
  };

  if (entry && now < entry.freshUntil) return entry.value;

  if (entry && now < entry.staleUntil) {
    // Serve stale immediately, refresh in background.
    if (!entry.refreshing) {
      entry.refreshing = true;
      fetcher()
        .then(keep)
        .catch(() => {
          entry.refreshing = false;
        });
    }
    return entry.value;
  }

  // Everyone who asks while the first answer is on its way waits for that one.
  const asked = running.get(key) as Promise<T> | undefined;
  if (asked) return asked;
  const answer = fetcher()
    .then((value) => {
      keep(value);
      return value;
    })
    .finally(() => running.delete(key));
  running.set(key, answer);
  return answer;
}

/** Try sources in order; first one that resolves wins. */
export async function firstOf<T>(
  attempts: Array<() => Promise<T>>
): Promise<T> {
  let lastError: unknown;
  for (const attempt of attempts) {
    try {
      return await attempt();
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError ?? new Error("All sources failed");
}
