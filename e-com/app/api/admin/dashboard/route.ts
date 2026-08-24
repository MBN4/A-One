import { NextRequest, NextResponse } from "next/server";
import * as dashboard from "@/server/services/admin/dashboard";
import { errorResponse } from "@/server/utils/apiError";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const stats = await dashboard.stats(req);
    return NextResponse.json(stats);
  } catch (err) {
    return errorResponse(err);
  }
}
