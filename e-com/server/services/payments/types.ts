export type PaymentProviderName = "JAZZCASH" | "EASYPAISA";

export interface InitiateOrderInput {
  orderNumber: string;
  /** Order total in paisa — the server-computed, authoritative amount. */
  amountPaisa: number;
  description: string;
}

/** What the checkout page needs to auto-submit an HTML form to the gateway. */
export interface InitiateResult {
  postUrl: string;
  fields: Record<string, string>;
}

export interface CallbackResult {
  /** True only if the gateway signature is valid AND it reports success. */
  success: boolean;
  /** Our own order number, extracted from the callback payload. */
  orderNumber: string;
  /** The gateway's own transaction id — the idempotency key alongside provider. */
  providerTxnId: string;
  /** Amount the GATEWAY reports, in paisa — NEVER trusted on its own, only
   *  used to detect/log a mismatch against the DB-computed order total. */
  amountPaisa: number;
  providerStatus: string;
  /** False when the secure hash doesn't verify — payload must be rejected. */
  signatureValid: boolean;
}

export interface PaymentProvider {
  name: PaymentProviderName;
  isConfigured(): boolean;
  initiate(order: InitiateOrderInput): InitiateResult;
  /** `payload` is the parsed callback body (form-encoded or JSON, per provider). */
  parseCallback(payload: Record<string, string>): CallbackResult;
}
