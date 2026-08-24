import { NextRequest, NextResponse } from "next/server";
import * as customerAuth from "@/server/services/auth/customerAuth";

export async function GET(req: NextRequest) {
  const customer = await customerAuth.getCustomerFromRequest(req);
  if (!customer) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }
  return NextResponse.json({ user: customer });
}
