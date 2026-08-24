import { NextRequest, NextResponse } from "next/server";
import * as adminCollections from "@/server/services/admin/collections";
import { parseOrThrow } from "@/server/validators/parse";
import { assignProductsSchema } from "@/server/validators/admin";
import { errorResponse } from "@/server/utils/apiError";
import { readJsonLimited } from "@/server/utils/request";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const input = parseOrThrow(assignProductsSchema, await readJsonLimited(req));
    const result = await adminCollections.assignProducts(req, params.id, input);
    return NextResponse.json(result);
  } catch (err) {
    return errorResponse(err);
  }
}
