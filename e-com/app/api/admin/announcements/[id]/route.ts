import { NextRequest, NextResponse } from "next/server";
import * as adminAnnouncements from "@/server/services/admin/announcements";
import { parseOrThrow } from "@/server/validators/parse";
import { updateAnnouncementSchema } from "@/server/validators/admin";
import { errorResponse } from "@/server/utils/apiError";
import { readJsonLimited } from "@/server/utils/request";

export const dynamic = "force-dynamic";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const input = parseOrThrow(updateAnnouncementSchema, await readJsonLimited(req));
    const announcement = await adminAnnouncements.update(req, params.id, input);
    return NextResponse.json({ announcement });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const result = await adminAnnouncements.remove(req, params.id);
    return NextResponse.json(result);
  } catch (err) {
    return errorResponse(err);
  }
}
