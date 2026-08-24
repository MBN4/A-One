import { NextRequest, NextResponse } from "next/server";
import * as products from "@/server/services/products";
import { errorResponse } from "@/server/utils/apiError";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const data = await products.list({
      collection: sp.get("collection") ?? undefined,
      brand: sp.get("brand") ?? undefined,
      q: sp.get("q") ?? undefined,
      sort: sp.get("sort") ?? undefined,
      page: sp.get("page") ?? undefined,
      pageSize: sp.get("pageSize") ?? undefined,
    });
    return NextResponse.json(data);
  } catch (err) {
    return errorResponse(err);
  }
}
