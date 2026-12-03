'use client';

type CacheEntry<T> = {
  data: T;
  fetchedAt: number;
};

const MAX_STALE_MS = 5 * 60 * 1000; // 5 min stale display window
const DEFAULT_FRESH_MS = 30 * 1000; // 30s fresh window

const memoryCache = new Map<string, CacheEntry<unknown>>();
const inFlight = new Map<string, Promise<{ ok: boolean; status: number; data: unknown }>>();

export function getCachedPortalData<T>(key: string): T | null {
  const entry = memoryCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.fetchedAt > MAX_STALE_MS) {
    memoryCache.delete(key);
    return null;
  }
  return entry.data as T;
}

export function invalidatePortalClientCache(key?: string): void {
  if (!key) {
    memoryCache.clear();
    return;
  }
  memoryCache.delete(key);
}

export async function fetchPortalCached<T>(
  key: string,
  baseUrl: string,
  opts?: { force?: boolean; freshMs?: number }
): Promise<{ ok: boolean; status: number; data: T | null }> {
  const force = Boolean(opts?.force);
  const freshMs = opts?.freshMs ?? DEFAULT_FRESH_MS;
  const cached = memoryCache.get(key);

  if (!force && cached && Date.now() - cached.fetchedAt < freshMs) {
    return { ok: true, status: 200, data: cached.data as T };
  }

  if (!force && inFlight.has(key)) {
    const res = await inFlight.get(key)!;
    return { ok: res.ok, status: res.status, data: res.data as T | null };
  }

  const sep = baseUrl.includes('?') ? '&' : '?';
  const fetchUrl = force ? `${baseUrl}${sep}refresh=1` : baseUrl;

  const promise = (async () => {
    try {
      const res = await fetch(fetchUrl, { cache: 'no-store' });
      const data = await res.json().catch(() => null);
      if (res.ok && data) {
        memoryCache.set(key, { data, fetchedAt: Date.now() });
      }
      return { ok: res.ok, status: res.status, data };
    } catch {
      return { ok: false, status: 0, data: null };
    } finally {
      inFlight.delete(key);
    }
  })();

  inFlight.set(key, promise);
  const result = await promise;
  return { ok: result.ok, status: result.status, data: result.data as T | null };
}
