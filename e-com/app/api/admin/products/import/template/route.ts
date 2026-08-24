import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/server/services/auth/adminAuth";
import { importTemplateCsv } from "@/server/services/admin/importer";
import { errorResponse } from "@/server/utils/apiError";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    await requireAdmin(req);
    const csv = importTemplateCsv();
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="product-import-template.csv"',
      },
    });
  } catch (err) {
    return errorResponse(err);
  }
}
