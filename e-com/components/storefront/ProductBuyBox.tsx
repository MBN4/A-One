"use client";

import * as React from "react";
import { cn } from "@/components/ui/cn";
import { Button } from "./ui/Button";
import { HeartIcon, CartIcon } from "./ui/icons";
import { useStore } from "./StoreProvider";
import { useCart } from "./lib/cart-context";

interface Variant {
  id: string;
  title: string;
  price: number;
  sku: string | null;
  stock: number;
}

/**
 * Product buy box: variant selector (if any), quantity stepper, add-to-cart,
 * wishlist, and a stock indicator.
 *
 * Add-to-cart stores only {productId, qty} locally and calls `/api/cart`, which
 * recomputes every price server-side — the client never sets price. The cart
 * drawer that opens afterwards is completed in Step 9.
 */
export function ProductBuyBox({
  productId,
  status,
  variants,
}: {
  productId: string;
  status: string;
  variants: Variant[];
}) {
  const { isWishlisted, toggleWishlist } = useStore();
  const { addItem } = useCart();
  const [variantId, setVariantId] = React.useState(variants[0]?.id ?? "");
  const [qty, setQty] = React.useState(1);
  const [adding, setAdding] = React.useState(false);
  const [added, setAdded] = React.useState(false);

  const selectedVariant = variants.find((v) => v.id === variantId) ?? null;
  const soldOut =
    status === "SOLD_OUT" || (variants.length > 0 && variants.every((v) => v.stock <= 0));
  const variantOut = selectedVariant ? selectedVariant.stock <= 0 : false;
  const disabled = soldOut || variantOut;
  const wished = isWishlisted(productId);

  async function handleAdd() {
    if (disabled || adding) return;
    setAdding(true);
    try {
      // Stores only {productId, qty}; CartProvider revalidates prices server-side.
      addItem(productId, qty);
      setAdded(true);
      setTimeout(() => setAdded(false), 2000);
    } finally {
      setAdding(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Availability */}
      <p className="flex items-center gap-2 text-sm">
        <span
          className={cn(
            "inline-block h-2 w-2 rounded-full",
            disabled ? "bg-sale" : "bg-emerald-500"
          )}
          aria-hidden
        />
        <span className={disabled ? "text-sale" : "text-text-muted"}>
          {disabled ? "Out of stock" : "In stock"}
        </span>
      </p>

      {/* Variant selector */}
      {variants.length > 0 && (
        <div>
          <label htmlFor="variant" className="mb-1.5 block text-sm font-medium">
            Size / Option
          </label>
          <select
            id="variant"
            value={variantId}
            onChange={(e) => setVariantId(e.target.value)}
            className="h-11 w-full max-w-xs rounded-control border border-border bg-surface px-3 text-sm outline-none focus:border-accent"
          >
            {variants.map((v) => (
              <option key={v.id} value={v.id} disabled={v.stock <= 0}>
                {v.title}
                {v.stock <= 0 ? " — Out of stock" : ""}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Quantity + Add to cart */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex h-12 items-center rounded-control border border-border bg-surface">
          <button
            type="button"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            aria-label="Decrease quantity"
            className="grid h-full w-11 place-items-center text-lg hover:bg-black/5 disabled:opacity-40"
            disabled={qty <= 1}
          >
            −
          </button>
          <span className="w-10 text-center text-sm tabular-nums" aria-live="polite">
            {qty}
          </span>
          <button
            type="button"
            onClick={() => setQty((q) => Math.min(99, q + 1))}
            aria-label="Increase quantity"
            className="grid h-full w-11 place-items-center text-lg hover:bg-black/5"
          >
            +
          </button>
        </div>

        <Button
          onClick={handleAdd}
          disabled={disabled || adding}
          size="lg"
          className="min-w-44 flex-1 sm:flex-none"
        >
          <CartIcon width={18} height={18} />
          {disabled ? "Sold out" : added ? "Added ✓" : adding ? "Adding…" : "Add to cart"}
        </Button>

        <Button
          variant="outline"
          size="lg"
          onClick={() => toggleWishlist(productId)}
          aria-pressed={wished}
          aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}
          className={cn("px-4", wished && "border-sale text-sale")}
        >
          <HeartIcon filled={wished} width={18} height={18} />
        </Button>
      </div>
    </div>
  );
}
