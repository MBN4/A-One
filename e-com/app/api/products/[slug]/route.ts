import { NextResponse } from "next/server";
import * as products from "@/server/services/products";
import { errorResponse } from "@/server/utils/apiError";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: { slug: string } }) {
  try {
    const product = await products.getBySlug(params.slug);
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    return NextResponse.json({ product });
  } catch (err) {
    return errorResponse(err);
  }
}
