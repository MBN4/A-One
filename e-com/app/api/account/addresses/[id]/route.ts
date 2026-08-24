import { NextRequest, NextResponse } from "next/server";
import * as addressService from "@/server/services/account/addresses";
import * as customerAuth from "@/server/services/auth/customerAuth";
import { updateAddressSchema } from "@/server/validators/account";
import { parseOrThrow } from "@/server/validators/parse";
import { errorResponse } from "@/server/utils/apiError";
import { unauthorized } from "@/server/utils/httpError";
import { readJsonLimited } from "@/server/utils/request";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const customer = await customerAuth.getCustomerFromRequest(req);
    if (!customer) throw unauthorized("Authentication required");
    const input = parseOrThrow(updateAddressSchema, await readJsonLimited(req));
    const address = await addressService.updateAddress(customer.id, params.id, input);
    return NextResponse.json({ address });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const customer = await customerAuth.getCustomerFromRequest(req);
    if (!customer) throw unauthorized("Authentication required");
    await addressService.deleteAddress(customer.id, params.id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
