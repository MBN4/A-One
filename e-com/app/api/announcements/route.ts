import { NextResponse } from "next/server";
import * as announcements from "@/server/services/announcements";
import { errorResponse } from "@/server/utils/apiError";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const items = await announcements.listActive();
    return NextResponse.json({ items });
  } catch (err) {
    return errorResponse(err);
  }
}
