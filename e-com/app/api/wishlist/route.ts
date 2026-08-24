import { NextRequest, NextResponse } from "next/server";
import * as wishlist from "@/server/services/wishlist";
import * as customerAuth from "@/server/services/auth/customerAuth";
import { wishlistItemSchema } from "@/server/validators/wishlist";
import { parseOrThrow } from "@/server/validators/parse";
import { errorResponse } from "@/server/utils/apiError";
import { enforceRateLimit, readJsonLimited } from "@/server/utils/request";
import { unauthorized } from "@/server/utils/httpError";

export const dynamic = "force-dynamic";

async function requireCustomerId(req: NextRequest): Promise<string> {
  const customer = await customerAuth.getCustomerFromRequest(req);
  if (!customer) throw unauthorized("Customer authentication required");
  return customer.id;
}

export async function GET(req: NextRequest) {
  try {
    const limited = await enforceRateLimit(req, "wishlist", 60, 60);
    if (limited) return limited;
    const customerId = await requireCustomerId(req);
    const items = await wishlist.list(customerId);
    return NextResponse.json({ items });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const limited = await enforceRateLimit(req, "wishlist", 60, 60);
    if (limited) return limited;
    const customerId = await requireCustomerId(req);
    const { productId } = parseOrThrow(wishlistItemSchema, await readJsonLimited(req));
    const result = await wishlist.add(customerId, productId);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const limited = await enforceRateLimit(req, "wishlist", 60, 60);
    if (limited) return limited;
    const customerId = await requireCustomerId(req);
    // Accept productId from body or query string.
    const fromQuery = req.nextUrl.searchParams.get("productId");
    const body = fromQuery ? { productId: fromQuery } : await readJsonLimited(req);
    const { productId } = parseOrThrow(wishlistItemSchema, body);
    const result = await wishlist.remove(customerId, productId);
    return NextResponse.json(result);
  } catch (err) {
    return errorResponse(err);
  }
}
