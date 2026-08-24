import { NextResponse } from "next/server";
import * as customerAuth from "@/server/services/auth/customerAuth";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  customerAuth.logout(res);
  return res;
}
