import { NextRequest, NextResponse } from "next/server";
import * as adminCollections from "@/server/services/admin/collections";
import { parseOrThrow } from "@/server/validators/parse";
import { createCollectionSchema } from "@/server/validators/collection";
import { errorResponse } from "@/server/utils/apiError";
import { readJsonLimited } from "@/server/utils/request";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const data = await adminCollections.list(req);
    return NextResponse.json({ collections: data });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const input = parseOrThrow(createCollectionSchema, await readJsonLimited(req));
    const collection = await adminCollections.create(req, input);
    return NextResponse.json({ collection }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
