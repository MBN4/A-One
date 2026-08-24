import { redis, redisReady } from "@/server/db/redis";
import { enqueueNotification } from "./queue";
import { otpSmsBody } from "./templates";

const OTP_TTL_SEC = 300; // 5 minutes
const MAX_ATTEMPTS = 5;

function otpKey(phone: string) {
  return `otp:${phone}`;
}
function attemptsKey(phone: string) {
  return `otp:attempts:${phone}`;
}

function generateCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

/**
 * Generic phone-verification OTP (signup / checkout). Stateless — stored in
 * Redis with a 5-minute TTL, not a DB table, consistent with the app's
 * cache/rate-limit usage of Redis. If Redis is down this fails closed (OTP
 * flows aren't safety-critical enough to fail open like caching does — an
 * unverifiable code should never be treated as verified).
 */
export async function requestOtp(phone: string): Promise<{ sent: boolean }> {
  if (!redisReady()) {
    console.warn("[otp] Redis unavailable — cannot issue OTP");
    return { sent: false };
  }
  const code = generateCode();
  await redis.set(otpKey(phone), code, "EX", OTP_TTL_SEC);
  await redis.del(attemptsKey(phone));

  await enqueueNotification({ type: "sms", to: phone, body: otpSmsBody(code) });
  return { sent: true };
}

export async function verifyOtp(phone: string, code: string): Promise<boolean> {
  if (!redisReady()) return false;

  const attempts = await redis.incr(attemptsKey(phone));
  if (attempts === 1) await redis.expire(attemptsKey(phone), OTP_TTL_SEC);
  if (attempts > MAX_ATTEMPTS) return false;

  const stored = await redis.get(otpKey(phone));
  if (!stored || stored !== code) return false;

  await redis.del(otpKey(phone));
  await redis.del(attemptsKey(phone));
  return true;
}
