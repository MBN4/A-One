import { NextRequest, NextResponse } from "next/server";
import * as accountOrders from "@/server/services/account/orders";
import * as customerAuth from "@/server/services/auth/customerAuth";
import { errorResponse } from "@/server/utils/apiError";
import { unauthorized } from "@/server/utils/httpError";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const customer = await customerAuth.getCustomerFromRequest(req);
    if (!customer) throw unauthorized("Authentication required");

    const url = new URL(req.url);
    const page = Math.max(1, Number(url.searchParams.get("page") ?? "1") || 1);
    const pageSize = Math.min(20, Math.max(1, Number(url.searchParams.get("pageSize") ?? "10") || 10));

    const result = await accountOrders.listOrders(customer.id, { page, pageSize });
    return NextResponse.json(result);
  } catch (err) {
    return errorResponse(err);
  }
}
