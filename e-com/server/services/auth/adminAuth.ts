import type { AdminUser } from "@prisma/client";
import { type NextRequest, type NextResponse } from "next/server";
import { prisma } from "@/server/db/prisma";
import { verifyPassword } from "@/server/utils/password";
import { signAccessToken, signRefreshToken, verifyToken } from "@/server/utils/jwt";
import { getAccessTokenFromRequest, clearAuthCookies } from "@/server/utils/cookies";
import { unauthorized } from "@/server/utils/httpError";
import type { AdminLoginInput } from "@/server/validators/auth";
import type { SessionTokens } from "./customerAuth";

const SCOPE = "admin" as const;

/** An AdminUser with the password hash stripped — safe to return to clients. */
export type SafeAdmin = Omit<AdminUser, "passwordHash">;

export interface AdminAuthResult {
  user: SafeAdmin;
  tokens: SessionTokens;
}

function toSafeAdmin(admin: AdminUser): SafeAdmin {
  const { passwordHash: _passwordHash, ...safe } = admin;
  return safe;
}

/** Verify admin credentials and issue scoped session tokens. Throws 401. */
export async function adminLogin(input: AdminLoginInput): Promise<AdminAuthResult> {
  const admin = await prisma.adminUser.findUnique({ where: { email: input.email } });
  if (!admin) {
    throw unauthorized("Invalid email or password");
  }

  const ok = await verifyPassword(input.password, admin.passwordHash);
  if (!ok) {
    throw unauthorized("Invalid email or password");
  }

  const payload = { sub: admin.id, scope: SCOPE };
  return {
    user: toSafeAdmin(admin),
    tokens: {
      access: signAccessToken(payload),
      refresh: signRefreshToken(payload),
    },
  };
}

/** Clear admin auth cookies on the response. */
export function adminLogout(res: NextResponse): void {
  clearAuthCookies(res, SCOPE);
}

/** Resolve the current admin from the request cookie, or null. */
export async function getAdminFromRequest(
  req: NextRequest
): Promise<SafeAdmin | null> {
  const token = getAccessTokenFromRequest(req, SCOPE);
  if (!token) return null;

  const payload = verifyToken(token, SCOPE);
  if (!payload) return null;

  const admin = await prisma.adminUser.findUnique({ where: { id: payload.sub } });
  return admin ? toSafeAdmin(admin) : null;
}

/** Return the current admin or throw 401. Use to guard admin services. */
export async function requireAdmin(req: NextRequest): Promise<SafeAdmin> {
  const admin = await getAdminFromRequest(req);
  if (!admin) {
    throw unauthorized("Admin authentication required");
  }
  return admin;
}
