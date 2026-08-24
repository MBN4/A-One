import { NextResponse } from "next/server";
import { enabledProviders } from "@/server/services/payments";

export const dynamic = "force-dynamic";

/** Public, secret-free: tells the checkout page which online gateways are
 *  configured so it can enable/disable JazzCash/Easypaisa radio options. */
export async function GET() {
  return NextResponse.json({ providers: enabledProviders() });
}
