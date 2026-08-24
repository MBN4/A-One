import { NextRequest, NextResponse } from "next/server";
import * as pages from "@/server/services/pages";
import { errorResponse } from "@/server/utils/apiError";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, { params }: { params: { slug: string } }) {
  try {
    const page = await pages.getBySlug(params.slug);
    if (!page) {
      return NextResponse.json({ error: "Page not found" }, { status: 404 });
    }
    return NextResponse.json({ page });
  } catch (err) {
    return errorResponse(err);
  }
}
