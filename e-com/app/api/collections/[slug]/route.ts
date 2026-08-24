import { NextRequest, NextResponse } from "next/server";
import * as collections from "@/server/services/collections";
import { errorResponse } from "@/server/utils/apiError";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, { params }: { params: { slug: string } }) {
  try {
    const sp = req.nextUrl.searchParams;
    const data = await collections.getBySlug(params.slug, {
      sort: sp.get("sort") ?? undefined,
      page: sp.get("page") ?? undefined,
      pageSize: sp.get("pageSize") ?? undefined,
    });
    if (!data) {
      return NextResponse.json({ error: "Collection not found" }, { status: 404 });
    }
    return NextResponse.json(data);
  } catch (err) {
    return errorResponse(err);
  }
}
