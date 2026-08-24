import { type NextRequest, type NextResponse } from "next/server";
import type { TokenScope } from "./jwt";

/** Access-token cookie names, one per scope. Customer and admin never share. */
export const COOKIE_NAME: Record<TokenScope, string> = {
  customer: "ss_customer",
  admin: "ss_admin",
};

/** Refresh-token cookie names, one per scope. */
export const REFRESH_COOKIE_NAME: Record<TokenScope, string> = {
  customer: "ss_customer_refresh",
  admin: "ss_admin_refresh",
};

const ACCESS_MAX_AGE = 60 * 15; // 15 minutes
const REFRESH_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

function baseOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
  };
}

/** Set httpOnly access + refresh cookies for a scope on the response. */
export function setAuthCookies(
  res: NextResponse,
  scope: TokenScope,
  tokens: { access: string; refresh: string }
): void {
  res.cookies.set(COOKIE_NAME[scope], tokens.access, {
    ...baseOptions(),
    maxAge: ACCESS_MAX_AGE,
  });
  res.cookies.set(REFRESH_COOKIE_NAME[scope], tokens.refresh, {
    ...baseOptions(),
    maxAge: REFRESH_MAX_AGE,
  });
}

/** Clear both auth cookies for a scope on the response. */
export function clearAuthCookies(res: NextResponse, scope: TokenScope): void {
  res.cookies.set(COOKIE_NAME[scope], "", { ...baseOptions(), maxAge: 0 });
  res.cookies.set(REFRESH_COOKIE_NAME[scope], "", { ...baseOptions(), maxAge: 0 });
}

/** Read the access-token cookie for a scope from an incoming request. */
export function getAccessTokenFromRequest(
  req: NextRequest,
  scope: TokenScope
): string | undefined {
  return req.cookies.get(COOKIE_NAME[scope])?.value;
}
