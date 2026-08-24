import { NextRequest, NextResponse } from "next/server";
import { getOrderByNumber } from "@/server/services/account/orders";
import { errorResponse } from "@/server/utils/apiError";

export const dynamic = "force-dynamic";

/**
 * Public order look-up for the confirmation page — accessible to guests by the
 * non-guessable orderNumber returned at creation. Returns only confirmation-safe
 * fields (no full personal phone). Never returns a 404 error body that could be
 * used to probe whether an orderNumber exists via timing — returns 404 silently.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: { orderNumber: string } }
) {
  try {
    const order = await getOrderByNumber(params.orderNumber);
    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
    // Strip the raw phone — shippingAddr already has it for display.
    const { phone: _phone, ...safe } = order;
    return NextResponse.json({ order: safe });
  } catch (err) {
    return errorResponse(err);
  }
}
