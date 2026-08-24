import { NextRequest, NextResponse } from "next/server";
import * as profileService from "@/server/services/account/profile";
import * as customerAuth from "@/server/services/auth/customerAuth";
import { updateProfileSchema } from "@/server/validators/account";
import { parseOrThrow } from "@/server/validators/parse";
import { errorResponse } from "@/server/utils/apiError";
import { unauthorized } from "@/server/utils/httpError";
import { readJsonLimited } from "@/server/utils/request";

export const dynamic = "force-dynamic";

export async function PATCH(req: NextRequest) {
  try {
    const customer = await customerAuth.getCustomerFromRequest(req);
    if (!customer) throw unauthorized("Authentication required");
    const input = parseOrThrow(updateProfileSchema, await readJsonLimited(req));
    const updated = await profileService.updateProfile(customer.id, input);
    return NextResponse.json({ user: updated });
  } catch (err) {
    return errorResponse(err);
  }
}
