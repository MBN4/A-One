import { NextRequest, NextResponse } from "next/server";
import { parseOrThrow } from "@/server/validators/parse";
import { adminLoginSchema } from "@/server/validators/auth";
import * as adminAuth from "@/server/services/auth/adminAuth";
import { setAuthCookies } from "@/server/utils/cookies";
import { errorResponse } from "@/server/utils/apiError";
import { enforceRateLimit } from "@/server/utils/request";

export async function POST(req: NextRequest) {
  try {
    const limited = await enforceRateLimit(req, "admin-auth-login", 10, 60);
    if (limited) return limited;

    const input = parseOrThrow(adminLoginSchema, await req.json().catch(() => ({})));
    const { user, tokens } = await adminAuth.adminLogin(input);
    const res = NextResponse.json({ user }, { status: 200 });
    setAuthCookies(res, "admin", tokens);
    return res;
  } catch (err) {
    return errorResponse(err);
  }
}
