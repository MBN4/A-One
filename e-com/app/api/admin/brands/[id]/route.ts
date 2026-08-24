import { NextRequest, NextResponse } from "next/server";
import * as adminBrands from "@/server/services/admin/brands";
import { parseOrThrow } from "@/server/validators/parse";
import { updateBrandSchema } from "@/server/validators/brand";
import { errorResponse } from "@/server/utils/apiError";
import { readJsonLimited } from "@/server/utils/request";

export const dynamic = "force-dynamic";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const input = parseOrThrow(updateBrandSchema, await readJsonLimited(req));
    const brand = await adminBrands.update(req, params.id, input);
    return NextResponse.json({ brand });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const result = await adminBrands.remove(req, params.id);
    return NextResponse.json(result);
  } catch (err) {
    return errorResponse(err);
  }
}
