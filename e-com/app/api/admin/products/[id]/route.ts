import { NextRequest, NextResponse } from "next/server";
import * as adminProducts from "@/server/services/admin/products";
import { parseOrThrow } from "@/server/validators/parse";
import { updateProductSchema } from "@/server/validators/product";
import { errorResponse } from "@/server/utils/apiError";
import { readJsonLimited } from "@/server/utils/request";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const product = await adminProducts.getById(req, params.id);
    return NextResponse.json({ product });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const input = parseOrThrow(updateProductSchema, await readJsonLimited(req));
    const product = await adminProducts.update(req, params.id, input);
    return NextResponse.json({ product });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const result = await adminProducts.remove(req, params.id);
    return NextResponse.json(result);
  } catch (err) {
    return errorResponse(err);
  }
}
