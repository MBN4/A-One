import crypto from "crypto";
import type { PaymentProvider, InitiateOrderInput, InitiateResult, CallbackResult } from "./types";

/**
 * JazzCash Hosted Checkout Page (HCP) integration — SANDBOX SHAPE.
 *
 * IMPORTANT: field names and the exact secure-hash field order below follow
 * JazzCash's publicly documented HCP integration pattern (sorted pp_* params,
 * HMAC-SHA256 keyed with the Integrity Salt). Confirm the current field list
 * against the merchant's live JazzCash integration guide before go-live —
 * gateways occasionally add/rename fields between API versions.
 *
 * Env: JAZZCASH_MERCHANT_ID, JAZZCASH_PASSWORD, JAZZCASH_INTEGRITY_SALT,
 *      JAZZCASH_RETURN_URL (defaults to `${NEXT_PUBLIC_SITE_URL}/api/payments/jazzcash/callback`),
 *      JAZZCASH_ENV=sandbox|live (selects the POST URL).
 */

const SANDBOX_URL =
  "https://sandbox.jazzcash.com.pk/CustomerPortal/transactionmanagement/merchantform/";
const LIVE_URL = "https://payments.jazzcash.com.pk/CustomerPortal/transactionmanagement/merchantform/";

function isConfigured(): boolean {
  return Boolean(
    process.env.JAZZCASH_MERCHANT_ID &&
      process.env.JAZZCASH_PASSWORD &&
      process.env.JAZZCASH_INTEGRITY_SALT
  );
}

function nowStamp(offsetMinutes = 0): string {
  const d = new Date(Date.now() + offsetMinutes * 60_000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}${pad(d.getHours())}${pad(
    d.getMinutes()
  )}${pad(d.getSeconds())}`;
}

/** JazzCash's documented HMAC-SHA256 scheme: sort pp_* values (excluding
 *  pp_SecureHash) by KEY name, join with '&', prefix the Integrity Salt. */
function computeSecureHash(fields: Record<string, string>, salt: string): string {
  const sortedKeys = Object.keys(fields)
    .filter((k) => k !== "pp_SecureHash" && fields[k] !== "")
    .sort();
  const joined = sortedKeys.map((k) => fields[k]).join("&");
  const hmac = crypto.createHmac("sha256", salt);
  hmac.update(`${salt}&${joined}`);
  return hmac.digest("hex").toUpperCase();
}

function initiate(order: InitiateOrderInput): InitiateResult {
  const merchantId = process.env.JAZZCASH_MERCHANT_ID!;
  const password = process.env.JAZZCASH_PASSWORD!;
  const salt = process.env.JAZZCASH_INTEGRITY_SALT!;
  const returnUrl =
    process.env.JAZZCASH_RETURN_URL ??
    `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/api/payments/jazzcash/callback`;

  const fields: Record<string, string> = {
    pp_Version: "1.1",
    pp_TxnType: "MWALLET",
    pp_Language: "EN",
    pp_MerchantID: merchantId,
    pp_Password: password,
    pp_TxnRefNo: order.orderNumber,
    // Already in paisa (Rs * 100) — matches how this app stores every price.
    pp_Amount: String(order.amountPaisa),
    pp_TxnCurrency: "PKR",
    pp_TxnDateTime: nowStamp(),
    pp_TxnExpiryDateTime: nowStamp(60),
    pp_BillReference: order.orderNumber,
    pp_Description: order.description.slice(0, 100),
    pp_ReturnURL: returnUrl,
  };
  fields.pp_SecureHash = computeSecureHash(fields, salt);

  const postUrl = process.env.JAZZCASH_ENV === "live" ? LIVE_URL : SANDBOX_URL;
  return { postUrl, fields };
}

function parseCallback(payload: Record<string, string>): CallbackResult {
  const salt = process.env.JAZZCASH_INTEGRITY_SALT ?? "";
  const receivedHash = payload.pp_SecureHash ?? "";
  const expectedHash = computeSecureHash(payload, salt);

  // Constant-time compare to avoid timing side-channels on the hash check.
  const signatureValid =
    receivedHash.length === expectedHash.length &&
    crypto.timingSafeEqual(Buffer.from(receivedHash), Buffer.from(expectedHash));

  return {
    signatureValid,
    orderNumber: payload.pp_TxnRefNo ?? payload.pp_BillReference ?? "",
    providerTxnId: payload.pp_RetreivalReferenceNo || payload.pp_TxnRefNo || "",
    // pp_Amount is JazzCash's own report of the amount — NEVER trusted as
    // truth; the callback handler reconciles it against the DB order total.
    amountPaisa: Number(payload.pp_Amount ?? 0),
    providerStatus: payload.pp_ResponseCode ?? "",
    success: signatureValid && payload.pp_ResponseCode === "000",
  };
}

export const jazzcash: PaymentProvider = {
  name: "JAZZCASH",
  isConfigured,
  initiate,
  parseCallback,
};
