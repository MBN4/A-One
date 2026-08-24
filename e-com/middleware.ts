import { NextRequest, NextResponse } from "next/server";
import { COOKIE_NAME } from "@/server/utils/cookies";
import { verifyEdgeToken } from "@/server/utils/edgeJwt";

const ADMIN_LOGIN_PAGE = "/admin/login";
const ADMIN_LOGIN_API = "/api/admin/auth/login";

/**
 * Production Content-Security-Policy, scoped to the domains this app
 * actually talks to (Step 12): the Cloudinary image CDN, the JazzCash/
 * Easypaisa hosted-checkout origins (the browser form-POSTs there directly —
 * `form-action` must allow it), and Sentry's error-ingest endpoint when
 * SENTRY_DSN is configured. `script-src`/`style-src` still need
 * 'unsafe-inline'/'unsafe-eval' for Next.js + styled-jsx; migrating to a
 * nonce-based policy is tracked as future work.
 */
const IMG_SOURCES = ["'self'", "data:", "https://res.cloudinary.com", "https://images.unsplash.com"];
const PAYMENT_FORM_ACTIONS = [
  "'self'",
  "https://sandbox.jazzcash.com.pk",
  "https://payments.jazzcash.com.pk",
  "https://easypaystg.easypaisa.com.pk",
  "https://easypay.easypaisa.com.pk",
];
const CONNECT_SOURCES = ["'self'", ...(process.env.SENTRY_DSN ? ["https://*.ingest.sentry.io"] : [])];

const CSP = [
  "default-src 'self'",
  `img-src ${IMG_SOURCES.join(" ")}`,
  "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  `connect-src ${CONNECT_SOURCES.join(" ")}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  `form-action ${PAYMENT_FORM_ACTIONS.join(" ")}`,
].join("; ");

function applySecurityHeaders(res: NextResponse): NextResponse {
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set("Content-Security-Policy", CSP);
  return res;
}

async function hasValidAdminToken(req: NextRequest): Promise<boolean> {
  const secret = process.env.JWT_SECRET;
  if (!secret) return false;
  const token = req.cookies.get(COOKIE_NAME.admin)?.value;
  const sub = await verifyEdgeToken(token, secret, "admin");
  return sub !== null;
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  let res: NextResponse;

  if (pathname.startsWith("/api/admin")) {
    // Admin API: 401 JSON when unauthenticated (except the login route).
    if (pathname === ADMIN_LOGIN_API || (await hasValidAdminToken(req))) {
      res = NextResponse.next();
    } else {
      res = NextResponse.json(
        { error: "Admin authentication required" },
        { status: 401 }
      );
    }
  } else if (pathname.startsWith("/admin")) {
    // Admin pages: redirect to login when unauthenticated.
    if (pathname === ADMIN_LOGIN_PAGE || (await hasValidAdminToken(req))) {
      res = NextResponse.next();
    } else {
      res = NextResponse.redirect(new URL(ADMIN_LOGIN_PAGE, req.url));
    }
  } else {
    res = NextResponse.next();
  }

  return applySecurityHeaders(res);
}

export const config = {
  // Run on everything except Next internals and static asset files, so
  // security headers apply to all app + API responses.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
