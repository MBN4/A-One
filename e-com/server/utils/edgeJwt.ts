import type { TokenScope } from "./jwt";

/**
 * Edge-runtime-safe HS256 JWT verification using Web Crypto.
 *
 * `jsonwebtoken` relies on Node's `crypto` module and cannot run inside
 * Next.js middleware (Edge runtime). This does a lightweight signature +
 * expiry + scope check — enough to gate routes. Authoritative DB checks live
 * in `requireAdmin` inside the services.
 */

function base64UrlToUint8(b64url: string): Uint8Array {
  const b64 = b64url.replace(/-/g, "+").replace(/_/g, "/");
  const pad = b64.length % 4 === 0 ? "" : "=".repeat(4 - (b64.length % 4));
  const binary = atob(b64 + pad);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function decodePayload(b64url: string): Record<string, unknown> | null {
  try {
    const json = new TextDecoder().decode(base64UrlToUint8(b64url));
    return JSON.parse(json);
  } catch {
    return null;
  }
}

/**
 * Verify an HS256 token against `secret` for the given `scope`.
 * Returns the subject id on success, or null if the token is missing,
 * malformed, wrongly signed, expired, or scoped for a different audience.
 */
export async function verifyEdgeToken(
  token: string | undefined,
  secret: string,
  scope: TokenScope
): Promise<string | null> {
  if (!token) return null;

  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, signatureB64] = parts;

  try {
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret) as BufferSource,
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );

    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      base64UrlToUint8(signatureB64) as BufferSource,
      new TextEncoder().encode(`${headerB64}.${payloadB64}`) as BufferSource
    );
    if (!valid) return null;

    const payload = decodePayload(payloadB64);
    if (!payload) return null;

    if (typeof payload.exp === "number" && payload.exp * 1000 < Date.now()) {
      return null;
    }
    if (payload.scope !== scope || typeof payload.sub !== "string") {
      return null;
    }

    return payload.sub;
  } catch {
    return null;
  }
}
