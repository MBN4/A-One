import { NextRequest, NextResponse } from "next/server";
import * as cart from "@/server/services/cart";
import { cartSyncSchema } from "@/server/validators/cart";
import { parseOrThrow } from "@/server/validators/parse";
import { errorResponse } from "@/server/utils/apiError";
import { enforceRateLimit, readJsonLimited } from "@/server/utils/request";

export async function POST(req: NextRequest) {
  try {
    const limited = await enforceRateLimit(req, "cart", 60, 60);
    if (limited) return limited;

    const input = parseOrThrow(cartSyncSchema, await readJsonLimited(req));
    const data = await cart.sync(input);
    return NextResponse.json(data);
  } catch (err) {
    return errorResponse(err);
  }
}
