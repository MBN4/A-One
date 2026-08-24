import { NextResponse } from "next/server";
import * as collections from "@/server/services/collections";
import { errorResponse } from "@/server/utils/apiError";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await collections.list();
    return NextResponse.json(data);
  } catch (err) {
    return errorResponse(err);
  }
}
