import { NextRequest, NextResponse } from "next/server";
import * as adminAnnouncements from "@/server/services/admin/announcements";
import { parseOrThrow } from "@/server/validators/parse";
import { createAnnouncementSchema } from "@/server/validators/admin";
import { errorResponse } from "@/server/utils/apiError";
import { readJsonLimited } from "@/server/utils/request";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const data = await adminAnnouncements.list(req);
    return NextResponse.json({ announcements: data });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const input = parseOrThrow(createAnnouncementSchema, await readJsonLimited(req));
    const announcement = await adminAnnouncements.create(req, input);
    return NextResponse.json({ announcement }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
