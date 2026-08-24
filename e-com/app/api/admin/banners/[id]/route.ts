import { NextRequest, NextResponse } from "next/server";
import * as adminBanners from "@/server/services/admin/banners";
import { parseOrThrow } from "@/server/validators/parse";
import { updateBannerSchema } from "@/server/validators/admin";
import { errorResponse } from "@/server/utils/apiError";
import { readJsonLimited } from "@/server/utils/request";

export const dynamic = "force-dynamic";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const input = parseOrThrow(updateBannerSchema, await readJsonLimited(req));
    const banner = await adminBanners.update(req, params.id, input);
    return NextResponse.json({ banner });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const result = await adminBanners.remove(req, params.id);
    return NextResponse.json(result);
  } catch (err) {
    return errorResponse(err);
  }
}
