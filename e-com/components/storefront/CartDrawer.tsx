"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { Overlay, OverlayHeader } from "./ui/Overlay";
import { Button } from "./ui/Button";
import { Price } from "./ui/Price";
import { formatPKR } from "./lib/format";
import { useCart } from "./lib/cart-context";

export function CartDrawer() {
  const { isOpen, close, displayItems, subtotal, loading, validating, updateQty, removeItem, count } =
    useCart();

  return (
    <Overlay open={isOpen} onClose={close} side="right" label="Shopping cart">
      <OverlayHeader title={`Your Cart${count ? ` (${count})` : ""}`} onClose={close} />

      {loading ? (
        <CartSkeleton />
      ) : displayItems.length === 0 ? (
        <EmptyCart onClose={close} />
      ) : (
        <>
          <ul className="flex-1 divide-y divide-border overflow-y-auto px-5">
            {displayItems.map((item) => (
              <li key={item.productId} className="flex gap-3 py-4">
                <Link
                  href={`/products/${item.slug}`}
                  onClick={close}
                  className="relative h-20 w-20 shrink-0 overflow-hidden rounded-control bg-bg-offwhite-alt"
                >
                  {item.image?.url && (
                    <Image src={item.image.url} alt={item.image.alt ?? item.title} fill sizes="80px" className="object-cover" />
                  )}
                </Link>
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/products/${item.slug}`}
                    onClick={close}
                    className="line-clamp-2 text-sm font-medium hover:text-accent-dark"
                  >
                    {item.title}
                  </Link>
                  <Price price={item.price} size="sm" className="mt-1" showPercent={false} />
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <QtyStepper
                      qty={item.qty}
                      onChange={(q) => updateQty(item.productId, q)}
                      small
                    />
                    <button
                      type="button"
                      onClick={() => removeItem(item.productId)}
                      className="text-xs text-text-muted underline hover:text-sale"
                    >
                      Remove
                    </button>
                  </div>
                </div>
                <div className="shrink-0 text-right text-sm font-semibold tabular-nums">
                  {formatPKR(item.lineTotal)}
                </div>
              </li>
            ))}
          </ul>

          <div className="border-t border-border px-5 py-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-text-muted">Subtotal {validating && "…"}</span>
              <span className="text-lg font-semibold tabular-nums">{formatPKR(subtotal)}</span>
            </div>
            <p className="mt-1 text-xs text-text-muted">Shipping calculated at checkout.</p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <Link href="/cart" onClick={close}>
                <Button variant="outline" className="w-full">
                  View Cart
                </Button>
              </Link>
              <Link href="/checkout" onClick={close}>
                <Button className="w-full">Checkout</Button>
              </Link>
            </div>
          </div>
        </>
      )}
    </Overlay>
  );
}

export function QtyStepper({
  qty,
  onChange,
  small = false,
}: {
  qty: number;
  onChange: (qty: number) => void;
  small?: boolean;
}) {
  const h = small ? "h-8" : "h-11";
  const w = small ? "w-8" : "w-10";
  return (
    <div className={`inline-flex ${h} items-center rounded-control border border-border`}>
      <button
        type="button"
        onClick={() => onChange(Math.max(1, qty - 1))}
        disabled={qty <= 1}
        aria-label="Decrease quantity"
        className={`grid ${w} h-full place-items-center hover:bg-black/5 disabled:opacity-40`}
      >
        −
      </button>
      <span className={`${small ? "w-7 text-xs" : "w-10 text-sm"} text-center tabular-nums`} aria-live="polite">
        {qty}
      </span>
      <button
        type="button"
        onClick={() => onChange(Math.min(999, qty + 1))}
        aria-label="Increase quantity"
        className={`grid ${w} h-full place-items-center hover:bg-black/5`}
      >
        +
      </button>
    </div>
  );
}

function EmptyCart({ onClose }: { onClose: () => void }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-lg font-medium">Your cart is empty</p>
      <p className="text-sm text-text-muted">Add products to get started.</p>
      <Link href="/collections" onClick={onClose}>
        <Button>Continue shopping</Button>
      </Link>
    </div>
  );
}

function CartSkeleton() {
  return (
    <div className="flex-1 space-y-4 px-5 py-4" aria-hidden>
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="flex gap-3">
          <div className="h-20 w-20 shrink-0 animate-pulse rounded-control bg-black/5" />
          <div className="flex-1 space-y-2 py-1">
            <div className="h-3 w-3/4 animate-pulse rounded bg-black/5" />
            <div className="h-3 w-1/3 animate-pulse rounded bg-black/5" />
            <div className="h-7 w-24 animate-pulse rounded bg-black/5" />
          </div>
        </div>
      ))}
    </div>
  );
}
