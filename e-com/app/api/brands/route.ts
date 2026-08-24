import { NextResponse } from "next/server";
import * as brands from "@/server/services/brands";
import { errorResponse } from "@/server/utils/apiError";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await brands.list();
    return NextResponse.json({ brands: data });
  } catch (err) {
    return errorResponse(err);
  }
}
