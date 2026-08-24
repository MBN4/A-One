"use client";

import * as React from "react";
import { toast } from "sonner";
import * as cart from "./cart";
import type { CartLine, CartSyncResult } from "./types";

/**
 * Cart state = React Context (chosen over Zustand to avoid a new dependency;
 * the app already standardises on context for storefront state).
 *
 * SINGLE SOURCE OF TRUTH FOR PRICES = THE SERVER. The client persists only
 * `{ productId, qty }` in localStorage (via `lib/cart.ts`). On mount and after
 * every mutation we POST the line items to `/api/cart`, which re-fetches every
 * price from the DB, drops SOLD_OUT/missing products, and returns recomputed
 * `subtotal`/`total`. We render from THAT response — a tampered localStorage
 * price is structurally impossible to display because we never store one.
 *
 * `count` is derived from local lines for an instant header badge; all money
 * (`items[].price`, `lineTotal`, `subtotal`) comes from the server result.
 */

interface CartContextValue {
  lines: cart.CartLineInput[];
  server: CartSyncResult | null;
  /** Display lines: server items with optimistic local qty applied. */
  displayItems: CartLine[];
  count: number;
  subtotal: number;
  loading: boolean; // first validation
  validating: boolean; // subsequent revalidations
  isOpen: boolean;
  open: () => void;
  close: () => void;
  addItem: (productId: string, qty?: number) => void;
  updateQty: (productId: string, qty: number) => void;
  removeItem: (productId: string) => void;
  clear: () => void;
}

const CartContext = React.createContext<CartContextValue | null>(null);

export function useCart(): CartContextValue {
  const ctx = React.useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within <CartProvider>");
  return ctx;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = React.useState<cart.CartLineInput[]>([]);
  const [server, setServer] = React.useState<CartSyncResult | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [validating, setValidating] = React.useState(false);
  const [isOpen, setIsOpen] = React.useState(false);

  const debounceRef = React.useRef<ReturnType<typeof setTimeout>>();
  const abortRef = React.useRef<AbortController>();
  const prunedRef = React.useRef(false);

  const revalidate = React.useCallback(async (immediate = false) => {
    clearTimeout(debounceRef.current);
    const run = async () => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setValidating(true);
      try {
        const res = await fetch("/api/cart", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ items: cart.readCart() }),
          signal: controller.signal,
        });

        if (res.status === 429) {
          const retry = Number(res.headers.get("Retry-After") ?? 0);
          toast.error("Please slow down", {
            description: retry ? `Try again in ${retry}s.` : "Too many requests.",
          });
          return;
        }
        if (!res.ok) {
          // Infra/other error — keep last good state, fail quietly.
          return;
        }

        const data = (await res.json()) as CartSyncResult;
        setServer(data);

        // Reconcile: drop products the server rejected (SOLD_OUT / missing).
        if (data.unavailable.length > 0) {
          const bad = new Set(data.unavailable.map((u) => u.productId));
          const kept = cart.readCart().filter((l) => !bad.has(l.productId));
          cart.writeCart(kept); // fires CART_UPDATED_EVENT → resyncs lines
          if (!prunedRef.current) {
            prunedRef.current = true;
            toast.info("Some items were removed", {
              description: "They are no longer available and were taken out of your cart.",
            });
          }
        }
      } catch (err) {
        if ((err as Error)?.name !== "AbortError") {
          /* network error — keep last good state */
        }
      } finally {
        setValidating(false);
        setLoading(false);
      }
    };
    if (immediate) await run();
    else debounceRef.current = setTimeout(run, 150);
  }, []);

  // Initial load + keep in sync with localStorage (this + other tabs).
  React.useEffect(() => {
    const sync = () => setLines(cart.readCart());
    sync();
    revalidate(true);
    const onUpdate = () => {
      sync();
      revalidate();
    };
    window.addEventListener(cart.CART_UPDATED_EVENT, onUpdate);
    window.addEventListener("storage", onUpdate);
    const onOpen = () => setIsOpen(true);
    window.addEventListener(cart.OPEN_CART_EVENT, onOpen);
    return () => {
      window.removeEventListener(cart.CART_UPDATED_EVENT, onUpdate);
      window.removeEventListener("storage", onUpdate);
      window.removeEventListener(cart.OPEN_CART_EVENT, onOpen);
    };
  }, [revalidate]);

  const addItem = React.useCallback(
    (productId: string, qty = 1) => {
      cart.addToCart(productId, qty); // updates localStorage + fires event → revalidate
      setIsOpen(true);
      toast.success("Added to cart");
    },
    []
  );

  const updateQty = React.useCallback((productId: string, qty: number) => {
    const items = cart.readCart();
    const line = items.find((l) => l.productId === productId);
    if (!line) return;
    line.qty = Math.max(1, Math.min(999, qty));
    cart.writeCart(items);
  }, []);

  const removeItem = React.useCallback((productId: string) => {
    cart.writeCart(cart.readCart().filter((l) => l.productId !== productId));
  }, []);

  const clear = React.useCallback(() => {
    cart.writeCart([]);
  }, []);

  // Display: server items are authoritative for price; apply optimistic local
  // qty so the stepper feels instant while the server round-trips.
  const displayItems: CartLine[] = React.useMemo(() => {
    if (!server) return [];
    const qtyById = new Map(lines.map((l) => [l.productId, l.qty]));
    return server.items.map((it) => {
      const q = qtyById.get(it.productId) ?? it.qty;
      return { ...it, qty: q, lineTotal: it.price * q };
    });
  }, [server, lines]);

  const count = lines.reduce((n, l) => n + l.qty, 0);
  const subtotal = displayItems.reduce((s, it) => s + it.lineTotal, 0);

  const value: CartContextValue = {
    lines,
    server,
    displayItems,
    count,
    subtotal,
    loading,
    validating,
    isOpen,
    open: () => setIsOpen(true),
    close: () => setIsOpen(false),
    addItem,
    updateQty,
    removeItem,
    clear,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
