import { NextRequest, NextResponse } from "next/server";
import * as accountOrders from "@/server/services/account/orders";
import * as customerAuth from "@/server/services/auth/customerAuth";
import { errorResponse } from "@/server/utils/apiError";
import { unauthorized } from "@/server/utils/httpError";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: { orderNumber: string } }
) {
  try {
    const customer = await customerAuth.getCustomerFromRequest(req);
    if (!customer) throw unauthorized("Authentication required");

    const order = await accountOrders.getOrder(customer.id, params.orderNumber);
    return NextResponse.json({ order });
  } catch (err) {
    return errorResponse(err);
  }
}
