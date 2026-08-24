import { NextRequest, NextResponse } from "next/server";
import * as adminAuth from "@/server/services/auth/adminAuth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const admin = await adminAuth.getAdminFromRequest(req);
  if (!admin) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }
  return NextResponse.json({ admin });
}
