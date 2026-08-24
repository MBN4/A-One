import { Prisma } from "@prisma/client";
import { prisma } from "@/server/db/prisma";
import { canTransition } from "@/server/utils/orderStatus";
import { notifyOrderStatusChanged } from "@/server/services/notifications";
import { jazzcash } from "./jazzcash";
import { easypaisa } from "./easypaisa";
import type { PaymentProvider, PaymentProviderName, InitiateResult } from "./types";

export type { PaymentProviderName, InitiateResult };

const PROVIDERS: Record<PaymentProviderName, PaymentProvider> = {
  JAZZCASH: jazzcash,
  EASYPAISA: easypaisa,
};

export function getProvider(name: string): PaymentProvider | null {
  const provider = PROVIDERS[name as PaymentProviderName];
  return provider ?? null;
}

/** Which gateways are enabled (creds present) — safe to expose to the client
 *  (booleans only, no secrets) so checkout can show/hide payment options. */
export function enabledProviders(): Record<PaymentProviderName, boolean> {
  return {
    JAZZCASH: jazzcash.isConfigured(),
    EASYPAISA: easypaisa.isConfigured(),
  };
}

/** Build the hosted-checkout redirect for a freshly created PENDING order. */
export function initiatePaymentForOrder(
  providerName: PaymentProviderName,
  order: { orderNumber: string; total: number }
): InitiateResult {
  const provider = PROVIDERS[providerName];
  if (!provider.isConfigured()) {
    throw new Error(`${providerName} is not configured`);
  }
  return provider.initiate({
    orderNumber: order.orderNumber,
    amountPaisa: order.total,
    description: `Skin Store order ${order.orderNumber}`,
  });
}

export interface CallbackProcessResult {
  ok: boolean;
  reason?: string;
}

/**
 * Processes a gateway callback for `providerName`. SECURITY-CRITICAL:
 *  1. The gateway signature must verify, or the payload is rejected outright.
 *  2. The order's total is the DB value — the gateway-reported amount is only
 *     compared against it (mismatch => treated as failed, never trusted).
 *  3. Idempotent: the (provider, txnRef) unique constraint means a duplicate/
 *     retried webhook for the same gateway transaction is a no-op the 2nd time.
 */
export async function processCallback(
  providerName: PaymentProviderName,
  rawPayload: Record<string, string>
): Promise<CallbackProcessResult> {
  const provider = PROVIDERS[providerName];
  if (!provider) return { ok: false, reason: "Unknown provider" };

  const parsed = provider.parseCallback(rawPayload);
  if (!parsed.signatureValid) {
    console.error(`[payments:${providerName}] rejected callback — invalid signature`, rawPayload);
    return { ok: false, reason: "Invalid signature" };
  }
  if (!parsed.orderNumber) {
    return { ok: false, reason: "Missing order reference" };
  }

  const order = await prisma.order.findUnique({
    where: { orderNumber: parsed.orderNumber },
    select: { id: true, total: true, status: true, phone: true, shippingAddr: true, orderNumber: true },
  });
  if (!order) return { ok: false, reason: "Order not found" };

  // NEVER trust the gateway's amount as truth — only use it to detect fraud/
  // mismatch. The order's own DB-computed `total` decides what was actually
  // owed. A mismatch fails the payment regardless of what the gateway claims.
  const amountMatches = parsed.amountPaisa === order.total;
  const finalSuccess = parsed.success && amountMatches;
  if (parsed.success && !amountMatches) {
    console.error(
      `[payments:${providerName}] amount mismatch on order ${order.orderNumber}: gateway=${parsed.amountPaisa} db=${order.total} — treating as failed`
    );
  }

  const txnRef = parsed.providerTxnId || `${providerName}-${parsed.orderNumber}`;

  try {
    await prisma.payment.create({
      data: {
        orderId: order.id,
        provider: providerName,
        txnRef,
        status: finalSuccess ? "SUCCESS" : "FAILED",
        amount: parsed.amountPaisa,
        rawPayload: rawPayload as Prisma.InputJsonValue,
        processedAt: new Date(),
      },
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      // Same (provider, txnRef) already processed — idempotent no-op.
      return { ok: true, reason: "Already processed" };
    }
    throw err;
  }

  if (order.status === "PENDING") {
    const next = finalSuccess ? "CONFIRMED" : "CANCELLED";
    if (canTransition(order.status, next)) {
      await prisma.order.update({ where: { id: order.id }, data: { status: next } });
      const addr = (order.shippingAddr ?? {}) as { name?: string; email?: string };
      notifyOrderStatusChanged(
        {
          orderNumber: order.orderNumber,
          customerName: addr.name ?? "Customer",
          phone: order.phone,
          email: addr.email ?? null,
        },
        next
      );
    }
  }

  return { ok: true };
}
