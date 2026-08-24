import { NextRequest, NextResponse } from "next/server";
import { parseOrThrow } from "@/server/validators/parse";
import { registerSchema } from "@/server/validators/auth";
import * as customerAuth from "@/server/services/auth/customerAuth";
import { setAuthCookies } from "@/server/utils/cookies";
import { errorResponse } from "@/server/utils/apiError";
import { enforceRateLimit } from "@/server/utils/request";

export async function POST(req: NextRequest) {
  try {
    const limited = await enforceRateLimit(req, "auth-register", 5, 60);
    if (limited) return limited;

    const input = parseOrThrow(registerSchema, await req.json().catch(() => ({})));
    const { user, tokens } = await customerAuth.register(input);
    const res = NextResponse.json({ user }, { status: 201 });
    setAuthCookies(res, "customer", tokens);
    return res;
  } catch (err) {
    return errorResponse(err);
  }
}
