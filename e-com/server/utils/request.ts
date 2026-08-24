import { NextRequest, NextResponse } from "next/server";
import { HttpError } from "./httpError";
import { rateLimit } from "./rateLimit";

/** Default max JSON body size for POST routes (100 KB). */
export const MAX_BODY_BYTES = 100 * 1024;

/** Best-effort client IP from proxy headers, falling back to a constant. */
export function getClientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip")?.trim() || "unknown";
}

/**
 * Read and JSON-parse a request body, enforcing a byte-size limit. Throws
 * HttpError 413 if too large, 400 if the body isn't valid JSON.
 */
export async function readJsonLimited(
  req: NextRequest,
  maxBytes: number = MAX_BODY_BYTES
): Promise<unknown> {
  const declared = req.headers.get("content-length");
  if (declared && Number(declared) > maxBytes) {
    throw new HttpError(413, "Payload too large");
  }

  const text = await req.text();
  // Byte length, not char length, to correctly measure multibyte payloads.
  if (Buffer.byteLength(text, "utf8") > maxBytes) {
    throw new HttpError(413, "Payload too large");
  }
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw new HttpError(400, "Invalid JSON body");
  }
}

/**
 * Enforce a per-IP+route rate limit. Returns a ready-to-send 429 response
 * (with a Retry-After header) when the limit is exceeded, or null to proceed.
 */
export async function enforceRateLimit(
  req: NextRequest,
  route: string,
  limit: number,
  windowSec: number
): Promise<NextResponse | null> {
  const ip = getClientIp(req);
  const { allowed, retryAfter } = await rateLimit(`${route}:${ip}`, limit, windowSec);
  if (allowed) return null;
  return NextResponse.json(
    { error: "Too many requests" },
    { status: 429, headers: { "Retry-After": String(retryAfter || windowSec) } }
  );
}
