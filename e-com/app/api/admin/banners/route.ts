import { NextRequest, NextResponse } from "next/server";
import * as adminBanners from "@/server/services/admin/banners";
import { parseOrThrow } from "@/server/validators/parse";
import { createBannerSchema } from "@/server/validators/admin";
import { errorResponse } from "@/server/utils/apiError";
import { readJsonLimited } from "@/server/utils/request";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const data = await adminBanners.list(req);
    return NextResponse.json({ banners: data });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const input = parseOrThrow(createBannerSchema, await readJsonLimited(req));
    const banner = await adminBanners.create(req, input);
    return NextResponse.json({ banner }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
