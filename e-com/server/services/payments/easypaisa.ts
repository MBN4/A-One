import crypto from "crypto";
import type { PaymentProvider, InitiateOrderInput, InitiateResult, CallbackResult } from "./types";

/**
 * Easypaisa hosted-checkout integration — SANDBOX SHAPE.
 *
 * IMPORTANT: same caveat as jazzcash.ts — field names below follow Easypaisa's
 * publicly documented Open/MA hosted-checkout pattern (storeId + orderRefNum +
 * HMAC-SHA256 request hash). Confirm the current field list against the
 * merchant's live Easypaisa integration guide before go-live.
 *
 * Env: EASYPAISA_STORE_ID, EASYPAISA_HASH_KEY, EASYPAISA_RETURN_URL
 *      (defaults to `${NEXT_PUBLIC_SITE_URL}/api/payments/easypaisa/callback`),
 *      EASYPAISA_ENV=sandbox|live.
 */

const SANDBOX_URL = "https://easypaystg.easypaisa.com.pk/easypay/Index.jsf";
const LIVE_URL = "https://easypay.easypaisa.com.pk/easypay/Index.jsf";

function isConfigured(): boolean {
  return Boolean(process.env.EASYPAISA_STORE_ID && process.env.EASYPAISA_HASH_KEY);
}

function computeHash(fields: Record<string, string>, key: string): string {
  const sortedKeys = Object.keys(fields)
    .filter((k) => k !== "merchantHashedReq" && fields[k] !== "")
    .sort();
  const joined = sortedKeys.map((k) => `${k}=${fields[k]}`).join("&");
  return crypto.createHmac("sha256", key).update(joined).digest("hex");
}

function expiryDate(hoursAhead = 24): string {
  const d = new Date(Date.now() + hoursAhead * 3600_000);
  const pad = (n: number) => String(n).padStart(2, "0");
  // Easypaisa expects DD/MM/YYYY HH:mm:ss
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(
    d.getMinutes()
  )}:${pad(d.getSeconds())}`;
}

function initiate(order: InitiateOrderInput): InitiateResult {
  const storeId = process.env.EASYPAISA_STORE_ID!;
  const hashKey = process.env.EASYPAISA_HASH_KEY!;
  const returnUrl =
    process.env.EASYPAISA_RETURN_URL ??
    `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/api/payments/easypaisa/callback`;

  const fields: Record<string, string> = {
    storeId,
    orderRefNum: order.orderNumber,
    // Easypaisa amount is in rupees (not paisa) with 2 decimals.
    amount: (order.amountPaisa / 100).toFixed(2),
    postBackURL: returnUrl,
    orderExpiryDateTime: expiryDate(),
    autoRedirect: "1",
    paymentMethod: "MA_Wallet_API",
  };
  fields.merchantHashedReq = computeHash(fields, hashKey);

  const postUrl = process.env.EASYPAISA_ENV === "live" ? LIVE_URL : SANDBOX_URL;
  return { postUrl, fields };
}

function parseCallback(payload: Record<string, string>): CallbackResult {
  const hashKey = process.env.EASYPAISA_HASH_KEY ?? "";
  const receivedHash = payload.merchantHashedReq ?? "";
  const expectedHash = computeHash(payload, hashKey);

  const signatureValid =
    receivedHash.length === expectedHash.length &&
    crypto.timingSafeEqual(Buffer.from(receivedHash), Buffer.from(expectedHash));

  // Easypaisa reports success as status "0000" (varies by API — confirm live).
  const providerStatus = payload.status ?? payload.responseCode ?? "";

  return {
    signatureValid,
    orderNumber: payload.orderRefNum ?? "",
    providerTxnId: payload.transactionId || payload.orderRefNum || "",
    amountPaisa: Math.round(Number(payload.amount ?? 0) * 100),
    providerStatus,
    success: signatureValid && (providerStatus === "0000" || providerStatus === "0"),
  };
}

export const easypaisa: PaymentProvider = {
  name: "EASYPAISA",
  isConfigured,
  initiate,
  parseCallback,
};
