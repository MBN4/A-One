import { redis, redisReady } from "@/server/db/redis";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  /** Seconds until the current window resets (for the Retry-After header). */
  retryAfter: number;
}

/**
 * Fixed-window rate limiter backed by Redis (INCR + EXPIRE).
 *
 * The first request in a window sets the counter and its TTL; subsequent
 * requests increment it. When the count exceeds `limit`, requests are denied
 * until the key expires.
 *
 * Fail-open: if Redis is unavailable, requests are always allowed (the app
 * stays available; rate limiting is best-effort, not a correctness guarantee).
 */
export async function rateLimit(
  key: string,
  limit: number,
  windowSec: number
): Promise<RateLimitResult> {
  const redisKey = `ratelimit:${key}`;

  if (!redisReady()) {
    return { allowed: true, remaining: limit, retryAfter: 0 };
  }

  try {
    const count = await redis.incr(redisKey);
    if (count === 1) {
      // First hit in this window — start the expiry clock.
      await redis.expire(redisKey, windowSec);
    }

    let ttl = await redis.ttl(redisKey);
    if (ttl < 0) {
      // Key had no TTL (edge case) — set one now.
      await redis.expire(redisKey, windowSec);
      ttl = windowSec;
    }

    const allowed = count <= limit;
    return {
      allowed,
      remaining: Math.max(0, limit - count),
      retryAfter: allowed ? 0 : ttl,
    };
  } catch (err) {
    console.warn(`[ratelimit] failed for ${key}:`, (err as Error).message);
    return { allowed: true, remaining: limit, retryAfter: 0 };
  }
}
