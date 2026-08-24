import { NextRequest, NextResponse } from "next/server";
import * as adminProducts from "@/server/services/admin/products";
import { parseOrThrow } from "@/server/validators/parse";
import { reorderImagesSchema } from "@/server/validators/admin";
import { errorResponse } from "@/server/utils/apiError";
import { readJsonLimited } from "@/server/utils/request";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const input = parseOrThrow(reorderImagesSchema, await readJsonLimited(req));
    const result = await adminProducts.reorderImages(req, params.id, input);
    return NextResponse.json(result);
  } catch (err) {
    return errorResponse(err);
  }
}
