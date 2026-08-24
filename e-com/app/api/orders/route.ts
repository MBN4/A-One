import { NextRequest, NextResponse } from "next/server";
import * as orders from "@/server/services/orders";
import * as customerAuth from "@/server/services/auth/customerAuth";
import * as notifications from "@/server/services/notifications";
import { initiatePaymentForOrder, type InitiateResult } from "@/server/services/payments";
import { createOrderSchema } from "@/server/validators/order";
import { parseOrThrow } from "@/server/validators/parse";
import { errorResponse } from "@/server/utils/apiError";
import { enforceRateLimit, readJsonLimited } from "@/server/utils/request";

export async function POST(req: NextRequest) {
  try {
    const limited = await enforceRateLimit(req, "orders", 10, 60);
    if (limited) return limited;

    const input = parseOrThrow(createOrderSchema, await readJsonLimited(req));
    // Attach the order to the customer if one is signed in (optional — COD
    // guest checkout is allowed).
    const customer = await customerAuth.getCustomerFromRequest(req);
    const order = await orders.create(input, customer?.id ?? null);

    // Fire-and-forget notification (never blocks the response).
    notifications.notifyOrderReceived({
      orderNumber: order.orderNumber,
      customerName: input.shipping.name,
      total: order.total,
      phone: input.shipping.phone,
      email: input.shipping.email ?? null,
    });

    // Online gateways: the order is created PENDING; hand the client the
    // hosted-checkout redirect. COD orders have no `payment` field.
    let payment: InitiateResult | undefined;
    if (input.paymentMethod === "JAZZCASH" || input.paymentMethod === "EASYPAISA") {
      try {
        payment = initiatePaymentForOrder(input.paymentMethod, order);
      } catch (err) {
        // Gateway not configured — this shouldn't happen if the checkout UI
        // only offers configured gateways, but fail safe rather than leave
        // the customer stuck with an uncollectable PENDING order.
        return NextResponse.json(
          { error: (err as Error).message || "Payment gateway unavailable" },
          { status: 503 }
        );
      }
    }

    return NextResponse.json({ order, payment }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
