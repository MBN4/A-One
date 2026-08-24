import { NextRequest, NextResponse } from "next/server";
import { uploadAdminImage } from "@/server/services/admin/upload";
import { errorResponse } from "@/server/utils/apiError";
import { badRequest } from "@/server/utils/httpError";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData().catch(() => null);
    const file = form?.get("file");
    if (!file || typeof file === "string") {
      throw badRequest("Expected a multipart form field 'file'");
    }
    const buffer = Buffer.from(await file.arrayBuffer());
    const folder = (form?.get("folder") as string) || undefined;
    const result = await uploadAdminImage(
      req,
      { buffer, mime: file.type, size: file.size },
      folder
    );
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
