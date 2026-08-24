import { NextRequest, NextResponse } from "next/server";
import * as adminPages from "@/server/services/admin/pages";
import { parseOrThrow } from "@/server/validators/parse";
import { createPageSchema } from "@/server/validators/admin";
import { errorResponse } from "@/server/utils/apiError";
import { readJsonLimited } from "@/server/utils/request";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const data = await adminPages.list(req);
    return NextResponse.json({ pages: data });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const input = parseOrThrow(createPageSchema, await readJsonLimited(req));
    const page = await adminPages.create(req, input);
    return NextResponse.json({ page }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
