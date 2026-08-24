import { NextRequest, NextResponse } from "next/server";
import { importProductsCsv, MAX_CSV_BYTES } from "@/server/services/admin/importer";
import { errorResponse } from "@/server/utils/apiError";
import { HttpError, badRequest } from "@/server/utils/httpError";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const CSV_MIME = ["text/csv", "application/vnd.ms-excel", "application/csv", "text/plain"];

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData().catch(() => null);
    const file = form?.get("file");
    if (!file || typeof file === "string") {
      throw badRequest("Expected a multipart form field 'file' containing a CSV");
    }

    const isCsvExt = file.name?.toLowerCase().endsWith(".csv");
    if (!isCsvExt && !CSV_MIME.includes(file.type)) {
      throw new HttpError(415, "File must be a .csv");
    }
    if (file.size > MAX_CSV_BYTES) {
      throw new HttpError(413, `CSV exceeds the ${MAX_CSV_BYTES / (1024 * 1024)}MB limit`);
    }

    const csvText = await file.text();
    const report = await importProductsCsv(req, csvText);
    return NextResponse.json(report);
  } catch (err) {
    return errorResponse(err);
  }
}
