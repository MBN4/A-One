import { NextResponse } from "next/server";
import { prisma } from "@/server/db/prisma";
import { redis, redisReady } from "@/server/db/redis";

export const dynamic = "force-dynamic";

/**
 * Load-balancer health check. Checks both dependencies directly (not via
 * `redisReady()`'s cached status alone, so a stale "ready" flag can't mask a
 * dead connection) and returns 503 if either is unreachable, so the LB can
 * pull this instance out of rotation. The app itself is still designed to
 * degrade gracefully if Redis alone is down (see server/utils/cache.ts) —
 * this endpoint is stricter on purpose, for orchestration/alerting.
 */
export async function GET() {
  const checks: Record<string, boolean> = { db: false, redis: false };

  try {
    await prisma.$queryRaw`SELECT 1`;
    checks.db = true;
  } catch {
    checks.db = false;
  }

  try {
    if (redisReady()) {
      const pong = await redis.ping();
      checks.redis = pong === "PONG";
    }
  } catch {
    checks.redis = false;
  }

  const healthy = checks.db && checks.redis;
  return NextResponse.json(
    { status: healthy ? "ok" : "degraded", checks, timestamp: new Date().toISOString() },
    { status: healthy ? 200 : 503 }
  );
}
