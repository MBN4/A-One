import { NextRequest, NextResponse } from "next/server";
import * as adminPages from "@/server/services/admin/pages";
import { parseOrThrow } from "@/server/validators/parse";
import { updatePageSchema } from "@/server/validators/admin";
import { errorResponse } from "@/server/utils/apiError";
import { readJsonLimited } from "@/server/utils/request";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const page = await adminPages.getById(req, params.id);
    return NextResponse.json({ page });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const input = parseOrThrow(updatePageSchema, await readJsonLimited(req));
    const page = await adminPages.update(req, params.id, input);
    return NextResponse.json({ page });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const result = await adminPages.remove(req, params.id);
    return NextResponse.json(result);
  } catch (err) {
    return errorResponse(err);
  }
}
