import { NextRequest, NextResponse } from "next/server";
import { processCallback } from "@/server/services/payments";
import { enforceRateLimit } from "@/server/utils/request";

export const dynamic = "force-dynamic";

/** Parses either form-urlencoded (JazzCash/Easypaisa's usual POST-back
 *  content type) or JSON, without a body-size limit bypass — capped at 100KB. */
async function parseBody(req: NextRequest): Promise<Record<string, string>> {
  const contentType = req.headers.get("content-type") ?? "";
  const text = await req.text();
  if (Buffer.byteLength(text, "utf8") > 100 * 1024) {
    throw new Error("Payload too large");
  }
  if (contentType.includes("application/json")) {
    return JSON.parse(text || "{}");
  }
  const params = new URLSearchParams(text);
  const out: Record<string, string> = {};
  params.forEach((v, k) => {
    out[k] = v;
  });
  return out;
}

/**
 * Gateway return/callback URL for JazzCash or Easypaisa. This is where the
 * user's browser (and/or the gateway's server-to-server webhook) lands after
 * completing the hosted checkout. Verifies the signature + reconciles the
 * amount server-side (never trusts the callback), then redirects the user to
 * the order confirmation page, which reflects the resulting order status.
 */
async function handle(req: NextRequest, params: { provider: string }): Promise<NextResponse> {
  const provider = params.provider.toUpperCase();

  const limited = await enforceRateLimit(req, `payments-callback-${provider}`, 60, 60);
  if (limited) return limited;

  let orderNumber = "";
  try {
    const payload =
      req.method === "GET"
        ? Object.fromEntries(req.nextUrl.searchParams.entries())
        : await parseBody(req);
    orderNumber = payload.pp_TxnRefNo || payload.pp_BillReference || payload.orderRefNum || "";
    const result = await processCallback(provider as never, payload);
    if (!result.ok) {
      console.error(`[payments:${provider}] callback rejected: ${result.reason}`);
    }
  } catch (err) {
    console.error(`[payments:${provider}] callback processing error:`, (err as Error).message);
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const dest = orderNumber ? `${siteUrl}/checkout/success/${orderNumber}` : `${siteUrl}/`;
  return NextResponse.redirect(dest, { status: 303 });
}

export async function POST(req: NextRequest, { params }: { params: { provider: string } }) {
  return handle(req, params);
}

/** Some gateways use GET for the browser return leg. */
export async function GET(req: NextRequest, { params }: { params: { provider: string } }) {
  return handle(req, params);
}
