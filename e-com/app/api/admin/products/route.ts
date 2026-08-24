import { NextRequest, NextResponse } from "next/server";
import * as adminProducts from "@/server/services/admin/products";
import { parseOrThrow } from "@/server/validators/parse";
import { createProductSchema } from "@/server/validators/product";
import { errorResponse } from "@/server/utils/apiError";
import { readJsonLimited } from "@/server/utils/request";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const data = await adminProducts.list(req, {
      q: sp.get("q") ?? undefined,
      status: sp.get("status") ?? undefined,
      brand: sp.get("brand") ?? undefined,
      collection: sp.get("collection") ?? undefined,
      page: sp.get("page") ?? undefined,
      pageSize: sp.get("pageSize") ?? undefined,
    });
    return NextResponse.json(data);
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const input = parseOrThrow(createProductSchema, await readJsonLimited(req));
    const product = await adminProducts.create(req, input);
    return NextResponse.json({ product }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
