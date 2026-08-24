/**
 * Shipping rules (all amounts in paisa, matching the DB integer convention).
 * Centralized so cart preview and order creation compute totals identically.
 */
export const SHIPPING_FLAT = 25_000; // Rs 250 flat
export const FREE_SHIPPING_THRESHOLD = 500_000; // free over Rs 5000

/** Shipping is free once the subtotal crosses the threshold, else flat rate. */
export function computeShipping(subtotal: number): number {
  if (subtotal <= 0) return 0;
  return subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FLAT;
}
