"use client";

/**
 * Minimal client cart persisted in localStorage as line items
 * `[{ productId, qty }]`. The client NEVER stores or sends a price — the
 * `/api/cart` endpoint (Step 4) re-fetches every price from the DB and
 * computes subtotal/shipping/total server-side. The full cart drawer + store
 * lands in Step 9; this helper is the forward-compatible foundation.
 */

export interface CartLineInput {
  productId: string;
  qty: number;
}

const KEY = "ss_cart";
export const CART_UPDATED_EVENT = "storefront:cart-updated";
export const OPEN_CART_EVENT = "storefront:open-cart";

export function readCart(): CartLineInput[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((l) => l && typeof l.productId === "string" && Number.isFinite(l.qty))
      .map((l) => ({ productId: l.productId, qty: Math.max(1, Math.floor(l.qty)) }));
  } catch {
    return [];
  }
}

export function writeCart(items: CartLineInput[]): void {
  window.localStorage.setItem(KEY, JSON.stringify(items));
  window.dispatchEvent(new CustomEvent(CART_UPDATED_EVENT));
}

export function cartCount(): number {
  return readCart().reduce((n, l) => n + l.qty, 0);
}

/** Add (or increment) a product line, then persist + notify listeners. */
export function addToCart(productId: string, qty = 1): void {
  const items = readCart();
  const existing = items.find((l) => l.productId === productId);
  if (existing) existing.qty = Math.min(999, existing.qty + qty);
  else items.push({ productId, qty: Math.min(999, Math.max(1, qty)) });
  writeCart(items);
}

/** Validate the current cart against the server (authoritative prices). */
export async function validateCart(): Promise<Response> {
  return fetch("/api/cart", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ items: readCart() }),
  });
}

export function openCart(): void {
  window.dispatchEvent(new CustomEvent(OPEN_CART_EVENT));
}
