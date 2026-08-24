import jwt, { type JwtPayload } from "jsonwebtoken";

export type TokenScope = "customer" | "admin";

export interface AuthTokenPayload {
  /** Subject — the user id (Customer.id or AdminUser.id). */
  sub: string;
  /** Which auth system this token belongs to. Customer and admin never mix. */
  scope: TokenScope;
}

const ACCESS_TTL = "15m";
const REFRESH_TTL = "7d";

function getSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is not set");
  return secret;
}

function getRefreshSecret(): string {
  const secret = process.env.JWT_REFRESH_SECRET;
  if (!secret) throw new Error("JWT_REFRESH_SECRET is not set");
  return secret;
}

/** Sign a short-lived (~15m) access token. */
export function signAccessToken(payload: AuthTokenPayload): string {
  return jwt.sign(payload, getSecret(), { expiresIn: ACCESS_TTL });
}

/** Sign a long-lived (~7d) refresh token, signed with a distinct secret. */
export function signRefreshToken(payload: AuthTokenPayload): string {
  return jwt.sign(payload, getRefreshSecret(), { expiresIn: REFRESH_TTL });
}

/**
 * Verify an access (default) or refresh token and return the typed payload,
 * or null if invalid/expired. Only tokens matching the given `scope` are
 * accepted, so a customer token can never satisfy an admin check.
 */
export function verifyToken(
  token: string,
  scope: TokenScope,
  kind: "access" | "refresh" = "access"
): AuthTokenPayload | null {
  try {
    const secret = kind === "refresh" ? getRefreshSecret() : getSecret();
    const decoded = jwt.verify(token, secret) as JwtPayload;
    if (
      typeof decoded.sub === "string" &&
      decoded.scope === scope
    ) {
      return { sub: decoded.sub, scope: decoded.scope as TokenScope };
    }
    return null;
  } catch {
    return null;
  }
}
