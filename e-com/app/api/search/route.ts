import { NextRequest, NextResponse } from "next/server";
import * as search from "@/server/services/search";
import { errorResponse } from "@/server/utils/apiError";
import { enforceRateLimit } from "@/server/utils/request";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const limited = await enforceRateLimit(req, "search", 30, 60);
    if (limited) return limited;

    const sp = req.nextUrl.searchParams;
    const data = await search.query(sp.get("q") ?? "", {
      page: sp.get("page") ?? undefined,
      pageSize: sp.get("pageSize") ?? undefined,
    });
    return NextResponse.json(data);
  } catch (err) {
    return errorResponse(err);
  }
}
