import { NextRequest, NextResponse } from "next/server";
import * as adminOrders from "@/server/services/admin/orders";
import { errorResponse } from "@/server/utils/apiError";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const data = await adminOrders.list(req, {
      status: sp.get("status") ?? undefined,
      q: sp.get("q") ?? undefined,
      page: sp.get("page") ?? undefined,
      pageSize: sp.get("pageSize") ?? undefined,
    });
    return NextResponse.json(data);
  } catch (err) {
    return errorResponse(err);
  }
}
