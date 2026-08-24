import { NextRequest, NextResponse } from "next/server";
import * as adminCollections from "@/server/services/admin/collections";
import { parseOrThrow } from "@/server/validators/parse";
import { updateCollectionSchema } from "@/server/validators/collection";
import { errorResponse } from "@/server/utils/apiError";
import { readJsonLimited } from "@/server/utils/request";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const collection = await adminCollections.getById(req, params.id);
    return NextResponse.json({ collection });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const input = parseOrThrow(updateCollectionSchema, await readJsonLimited(req));
    const collection = await adminCollections.update(req, params.id, input);
    return NextResponse.json({ collection });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const result = await adminCollections.remove(req, params.id);
    return NextResponse.json(result);
  } catch (err) {
    return errorResponse(err);
  }
}
