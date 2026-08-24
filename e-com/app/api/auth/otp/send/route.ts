import { NextRequest, NextResponse } from "next/server";
import { requestOtp } from "@/server/notify/otp";
import { requestOtpSchema } from "@/server/validators/otp";
import { parseOrThrow } from "@/server/validators/parse";
import { errorResponse } from "@/server/utils/apiError";
import { enforceRateLimit, readJsonLimited } from "@/server/utils/request";

/**
 * Requests a 6-digit SMS OTP for phone verification (signup/checkout).
 * Available for future use; not currently required by checkout (COD guest
 * checkout stays phone-verification-optional, per the Step 10 UX).
 */
export async function POST(req: NextRequest) {
  try {
    const limited = await enforceRateLimit(req, "otp-send", 5, 60);
    if (limited) return limited;

    const input = parseOrThrow(requestOtpSchema, await readJsonLimited(req));
    const result = await requestOtp(input.phone);
    return NextResponse.json(result);
  } catch (err) {
    return errorResponse(err);
  }
}
