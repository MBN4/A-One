import { NextRequest, NextResponse } from "next/server";
import * as adminBrands from "@/server/services/admin/brands";
import { parseOrThrow } from "@/server/validators/parse";
import { createBrandSchema } from "@/server/validators/brand";
import { errorResponse } from "@/server/utils/apiError";
import { readJsonLimited } from "@/server/utils/request";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const data = await adminBrands.list(req);
    return NextResponse.json({ brands: data });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const input = parseOrThrow(createBrandSchema, await readJsonLimited(req));
    const brand = await adminBrands.create(req, input);
    return NextResponse.json({ brand }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
