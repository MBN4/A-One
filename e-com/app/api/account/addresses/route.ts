import { NextRequest, NextResponse } from "next/server";
import * as addressService from "@/server/services/account/addresses";
import * as customerAuth from "@/server/services/auth/customerAuth";
import { createAddressSchema } from "@/server/validators/account";
import { parseOrThrow } from "@/server/validators/parse";
import { errorResponse } from "@/server/utils/apiError";
import { unauthorized } from "@/server/utils/httpError";
import { readJsonLimited } from "@/server/utils/request";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const customer = await customerAuth.getCustomerFromRequest(req);
    if (!customer) throw unauthorized("Authentication required");
    const addresses = await addressService.listAddresses(customer.id);
    return NextResponse.json({ addresses });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const customer = await customerAuth.getCustomerFromRequest(req);
    if (!customer) throw unauthorized("Authentication required");
    const input = parseOrThrow(createAddressSchema, await readJsonLimited(req));
    const address = await addressService.createAddress(customer.id, input);
    return NextResponse.json({ address }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
