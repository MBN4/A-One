import { NextRequest, NextResponse } from "next/server";
import { verifyOtp } from "@/server/notify/otp";
import { verifyOtpSchema } from "@/server/validators/otp";
import { parseOrThrow } from "@/server/validators/parse";
import { errorResponse } from "@/server/utils/apiError";
import { enforceRateLimit, readJsonLimited } from "@/server/utils/request";

export async function POST(req: NextRequest) {
  try {
    const limited = await enforceRateLimit(req, "otp-verify", 10, 60);
    if (limited) return limited;

    const input = parseOrThrow(verifyOtpSchema, await readJsonLimited(req));
    const verified = await verifyOtp(input.phone, input.code);
    return NextResponse.json({ verified });
  } catch (err) {
    return errorResponse(err);
  }
}
