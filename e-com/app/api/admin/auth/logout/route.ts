import { NextResponse } from "next/server";
import * as adminAuth from "@/server/services/auth/adminAuth";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  adminAuth.adminLogout(res);
  return res;
}
