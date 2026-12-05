/**
 * Shared fetch for live lookups: short timeout, polite User-Agent, and a small in-memory cache.
 * Nothing is written to the database; the cache lives in RAM for an hour and is gone on restart.
 */
const UA = "Slangwise/1.0 (language-learning app; live usage lookups)";
const TTL_MS = 60 * 60 * 1000;
const MAX_ENTRIES = 500;

const cache = new Map<string, { at: number; value: unknown }>();

/** GET a URL as JSON. Returns null on timeout, network error, 404 or any non-OK status (and caches that too). */
export async function fetchJson<T>(url: string, timeoutMs = 1500): Promise<T | null> {
  const hit = cache.get(url);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value as T | null;
  let value: T | null = null;
  let cacheable = true;
  try {
    const r = await fetch(url, { headers: { "User-Agent": UA, "Api-User-Agent": UA, Accept: "application/json" }, signal: AbortSignal.timeout(timeoutMs) });
    if (r.ok) value = (await r.json()) as T;
    else if (r.status === 429 || r.status >= 500) cacheable = false; // temporary: try again next time
  } catch {
    cacheable = false; // timeout or network error: don't remember the miss
  }
  if (cacheable) {
    if (cache.size >= MAX_ENTRIES) cache.delete(cache.keys().next().value!);
    cache.set(url, { at: Date.now(), value });
  }
  return value;
}
