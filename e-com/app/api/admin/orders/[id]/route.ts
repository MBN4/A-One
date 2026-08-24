import { NextRequest, NextResponse } from "next/server";
import * as adminOrders from "@/server/services/admin/orders";
import { parseOrThrow } from "@/server/validators/parse";
import { updateOrderStatusSchema, setTrackingSchema } from "@/server/validators/admin";
import { errorResponse } from "@/server/utils/apiError";
import { readJsonLimited } from "@/server/utils/request";
import { badRequest } from "@/server/utils/httpError";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const order = await adminOrders.getById(req, params.id);
    return NextResponse.json({ order });
  } catch (err) {
    return errorResponse(err);
  }
}

// PATCH handles either a status change or setting a tracking number.
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const body = (await readJsonLimited(req)) as Record<string, unknown>;
    if ("status" in body) {
      const input = parseOrThrow(updateOrderStatusSchema, body);
      const order = await adminOrders.updateStatus(req, params.id, input);
      return NextResponse.json({ order });
    }
    if ("trackingNumber" in body) {
      const input = parseOrThrow(setTrackingSchema, body);
      const order = await adminOrders.setTracking(req, params.id, input);
      return NextResponse.json({ order });
    }
    throw badRequest("Provide either 'status' or 'trackingNumber'");
  } catch (err) {
    return errorResponse(err);
  }
}
