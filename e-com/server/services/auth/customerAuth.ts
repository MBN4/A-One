import type { Customer } from "@prisma/client";
import { type NextRequest, type NextResponse } from "next/server";
import { prisma } from "@/server/db/prisma";
import { hashPassword, verifyPassword } from "@/server/utils/password";
import { signAccessToken, signRefreshToken, verifyToken } from "@/server/utils/jwt";
import { getAccessTokenFromRequest, clearAuthCookies } from "@/server/utils/cookies";
import { conflict, unauthorized } from "@/server/utils/httpError";
import type { RegisterInput, LoginInput } from "@/server/validators/auth";

const SCOPE = "customer" as const;

/** A Customer with the password hash stripped — safe to return to clients. */
export type SafeCustomer = Omit<Customer, "passwordHash">;

/** Signed access + refresh tokens the route attaches as httpOnly cookies. */
export interface SessionTokens {
  access: string;
  refresh: string;
}

export interface AuthResult {
  user: SafeCustomer;
  tokens: SessionTokens;
}

function toSafeCustomer(customer: Customer): SafeCustomer {
  const { passwordHash: _passwordHash, ...safe } = customer;
  return safe;
}

function issueTokens(customerId: string): SessionTokens {
  const payload = { sub: customerId, scope: SCOPE };
  return {
    access: signAccessToken(payload),
    refresh: signRefreshToken(payload),
  };
}

/** Register a new customer and issue session tokens. Throws 409 if the email
 *  is already registered. The password is stored only as a bcrypt hash. */
export async function register(input: RegisterInput): Promise<AuthResult> {
  const existing = await prisma.customer.findUnique({ where: { email: input.email } });
  if (existing) {
    throw conflict("An account with this email already exists");
  }

  const passwordHash = await hashPassword(input.password);
  const customer = await prisma.customer.create({
    data: {
      name: input.name,
      email: input.email,
      phone: input.phone ?? null,
      passwordHash,
    },
  });

  return { user: toSafeCustomer(customer), tokens: issueTokens(customer.id) };
}

/** Verify credentials and issue session tokens. Throws 401 on bad login. */
export async function login(input: LoginInput): Promise<AuthResult> {
  const customer = await prisma.customer.findUnique({ where: { email: input.email } });
  if (!customer) {
    throw unauthorized("Invalid email or password");
  }

  const ok = await verifyPassword(input.password, customer.passwordHash);
  if (!ok) {
    throw unauthorized("Invalid email or password");
  }

  return { user: toSafeCustomer(customer), tokens: issueTokens(customer.id) };
}

/** Clear customer auth cookies on the response. */
export function logout(res: NextResponse): void {
  clearAuthCookies(res, SCOPE);
}

/** Resolve the current customer from the request cookie, or null. */
export async function getCustomerFromRequest(
  req: NextRequest
): Promise<SafeCustomer | null> {
  const token = getAccessTokenFromRequest(req, SCOPE);
  if (!token) return null;

  const payload = verifyToken(token, SCOPE);
  if (!payload) return null;

  const customer = await prisma.customer.findUnique({ where: { id: payload.sub } });
  return customer ? toSafeCustomer(customer) : null;
}
