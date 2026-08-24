import { NextRequest, NextResponse } from "next/server";
import { parseOrThrow } from "@/server/validators/parse";
import { loginSchema } from "@/server/validators/auth";
import * as customerAuth from "@/server/services/auth/customerAuth";
import { setAuthCookies } from "@/server/utils/cookies";
import { errorResponse } from "@/server/utils/apiError";
import { enforceRateLimit } from "@/server/utils/request";

export async function POST(req: NextRequest) {
  try {
    const limited = await enforceRateLimit(req, "auth-login", 10, 60);
    if (limited) return limited;

    const input = parseOrThrow(loginSchema, await req.json().catch(() => ({})));
    const { user, tokens } = await customerAuth.login(input);
    const res = NextResponse.json({ user }, { status: 200 });
    setAuthCookies(res, "customer", tokens);
    return res;
  } catch (err) {
    return errorResponse(err);
  }
}
