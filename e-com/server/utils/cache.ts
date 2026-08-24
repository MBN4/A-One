import { redis, redisReady } from "@/server/db/redis";

/**
 * Redis cache helpers (cache-aside). Every helper is fail-open: if Redis is
 * unavailable the app keeps working, just without caching.
 */

/** Read + JSON-parse a cached value, or null on miss / Redis error. */
export async function cacheGet<T>(key: string): Promise<T | null> {
  if (!redisReady()) return null;
  try {
    const raw = await redis.get(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch (err) {
    console.warn(`[cache] get failed for ${key}:`, (err as Error).message);
    return null;
  }
}

/** JSON-serialize + store a value with a TTL (seconds). No-op on Redis error. */
export async function cacheSet(key: string, value: unknown, ttlSeconds: number): Promise<void> {
  if (!redisReady()) return;
  try {
    await redis.set(key, JSON.stringify(value), "EX", ttlSeconds);
  } catch (err) {
    console.warn(`[cache] set failed for ${key}:`, (err as Error).message);
  }
}

/**
 * Delete keys matching a glob pattern (e.g. `products:list:*`). Uses SCAN to
 * avoid blocking Redis. No-op on Redis error.
 */
export async function cacheDel(pattern: string): Promise<void> {
  if (!redisReady()) return;
  try {
    if (!pattern.includes("*")) {
      await redis.del(pattern);
      return;
    }
    let cursor = "0";
    do {
      const [next, keys] = await redis.scan(cursor, "MATCH", pattern, "COUNT", 100);
      cursor = next;
      if (keys.length) await redis.del(...keys);
    } while (cursor !== "0");
  } catch (err) {
    console.warn(`[cache] del failed for ${pattern}:`, (err as Error).message);
  }
}

/**
 * Cache-aside wrapper. Returns the cached value on HIT; otherwise runs
 * `fetchFn`, caches the result, and returns it. Logs HIT/MISS. If Redis is
 * down it transparently falls back to calling `fetchFn` every time.
 */
export async function cached<T>(
  key: string,
  ttlSeconds: number,
  fetchFn: () => Promise<T>
): Promise<T> {
  const hit = await cacheGet<T>(key);
  if (hit !== null) {
    console.info(`[cache] HIT ${key}`);
    return hit;
  }
  console.info(`[cache] MISS ${key}`);
  const value = await fetchFn();
  // Don't cache null/undefined (treat as non-cacheable, e.g. 404s).
  if (value !== null && value !== undefined) {
    await cacheSet(key, value, ttlSeconds);
  }
  return value;
}
