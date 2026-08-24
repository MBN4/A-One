import Redis from "ioredis";

/**
 * Singleton ioredis client.
 *
 * Resilience is the priority: the app MUST keep working when Redis is down.
 *  - `lazyConnect` so constructing the client never throws.
 *  - `enableOfflineQueue: false` so commands fail fast (reject) instead of
 *    queueing forever while disconnected — callers catch and degrade.
 *  - `maxRetriesPerRequest: 1` so a single command can't hang the request.
 *  - A bounded `retryStrategy` that backs off and stops hammering a dead server.
 *  - An `error` listener so ioredis error events never crash the process.
 */

const globalForRedis = globalThis as unknown as {
  redis?: Redis;
  redisWarned?: boolean;
};

function createClient(): Redis {
  const url = process.env.REDIS_URL || "redis://127.0.0.1:6379";

  const client = new Redis(url, {
    lazyConnect: true,
    enableOfflineQueue: false,
    maxRetriesPerRequest: 1,
    connectTimeout: 1000,
    retryStrategy(times) {
      // Back off up to 5s; keep trying so it self-heals when Redis returns,
      // but never blocks a request thanks to enableOfflineQueue: false.
      return Math.min(times * 200, 5000);
    },
  });

  client.on("error", (err) => {
    // Log once per process to avoid flooding logs while Redis is unreachable.
    if (!globalForRedis.redisWarned) {
      globalForRedis.redisWarned = true;
      console.warn(
        `[redis] unavailable — running in degraded mode (no cache / no rate limit): ${err.message}`
      );
    }
  });

  client.on("ready", () => {
    globalForRedis.redisWarned = false;
    console.info("[redis] connected");
  });

  // Kick off the connection without awaiting; failures surface via 'error'.
  client.connect().catch(() => {
    /* handled by the 'error' listener */
  });

  return client;
}

export const redis: Redis = globalForRedis.redis ?? createClient();

if (process.env.NODE_ENV !== "production") {
  globalForRedis.redis = redis;
}

/** True when the client currently has a live connection. */
export function redisReady(): boolean {
  return redis.status === "ready";
}
