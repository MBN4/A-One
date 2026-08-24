/**
 * Courier tracking. v1 = manual tracking number entered by an admin
 * (`server/services/admin/orders.ts::setTracking`, wired since Step 6),
 * displayed on the order-detail page (admin + `/account/orders/[orderNumber]`)
 * and emailed/SMS'd to the customer on ship (`notifyOrderStatusChanged`).
 *
 * This module defines the interface a real courier-API integration (TCS,
 * Leopards, etc.) would implement later, so admin "set tracking" can be
 * swapped for "fetch live status from courier" without touching callers.
 * Entirely env-gated and unused unless COURIER_API_PROVIDER is set — no
 * behavior changes until then.
 */
export interface TrackingEvent {
  status: string;
  location?: string;
  timestamp: string;
}

export interface CourierProvider {
  name: string;
  /** Fetch the live tracking timeline for a tracking number from the courier's API. */
  getTracking(trackingNumber: string): Promise<TrackingEvent[]>;
}

/** Stub — returns null (not configured) unless a real provider is wired up. */
export function getCourierProvider(): CourierProvider | null {
  const provider = process.env.COURIER_API_PROVIDER;
  if (!provider) return null;

  // TODO: implement real TCS / Leopards client behind this interface when
  // COURIER_API_KEY / COURIER_API_PROVIDER are supplied. Until then, the
  // manual admin-entered `Order.trackingNumber` (Step 6) remains the source
  // of truth shown to customers.
  console.warn(`[tracking] COURIER_API_PROVIDER="${provider}" is set but no client is implemented yet.`);
  return null;
}
