"use client";

import Image from "next/image";
import Link from "next/link";
import { Container } from "@/components/storefront/ui/Container";
import { Button } from "@/components/storefront/ui/Button";
import { Price } from "@/components/storefront/ui/Price";
import { QtyStepper } from "@/components/storefront/CartDrawer";
import { formatPKR } from "@/components/storefront/lib/format";
import { useCart } from "@/components/storefront/lib/cart-context";

export default function CartPage() {
  const { displayItems, subtotal, loading, validating, updateQty, removeItem, count } = useCart();

  return (
    <Container className="py-10">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Your Cart</h1>

      {loading ? (
        <CartPageSkeleton />
      ) : displayItems.length === 0 ? (
        <div className="mt-16 flex flex-col items-center gap-4 text-center">
          <p className="text-lg font-medium">Your cart is empty</p>
          <p className="text-sm text-text-muted">Browse our collections and add something you love.</p>
          <Link href="/collections">
            <Button>Continue shopping</Button>
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_340px]">
          {/* Line items */}
          <div className="divide-y divide-border border-y border-border">
            {displayItems.map((item) => (
              <div key={item.productId} className="flex gap-4 py-5">
                <Link
                  href={`/products/${item.slug}`}
                  className="relative h-24 w-24 shrink-0 overflow-hidden rounded-control bg-bg-offwhite-alt"
                >
                  {item.image?.url && (
                    <Image src={item.image.url} alt={item.image.alt ?? item.title} fill sizes="96px" className="object-cover" />
                  )}
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <Link
                    href={`/products/${item.slug}`}
                    className="text-sm font-medium hover:text-accent-dark sm:text-base"
                  >
                    {item.title}
                  </Link>
                  <Price price={item.price} size="sm" className="mt-1" showPercent={false} />
                  <div className="mt-auto flex items-center gap-4 pt-3">
                    <QtyStepper qty={item.qty} onChange={(q) => updateQty(item.productId, q)} />
                    <button
                      type="button"
                      onClick={() => removeItem(item.productId)}
                      className="text-sm text-text-muted underline hover:text-sale"
                    >
                      Remove
                    </button>
                  </div>
                </div>
                <div className="shrink-0 text-right font-semibold tabular-nums">
                  {formatPKR(item.lineTotal)}
                </div>
              </div>
            ))}
          </div>

          {/* Summary */}
          <aside className="h-fit rounded-card border border-border bg-surface p-5 lg:sticky lg:top-24">
            <h2 className="text-lg font-semibold">Order Summary</h2>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-text-muted">Subtotal ({count} items) {validating && "…"}</dt>
                <dd className="tabular-nums">{formatPKR(subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-text-muted">Shipping</dt>
                <dd className="text-text-muted">Calculated at checkout</dd>
              </div>
              <div className="mt-2 flex justify-between border-t border-border pt-3 text-base font-semibold">
                <dt>Total so far</dt>
                <dd className="tabular-nums">{formatPKR(subtotal)}</dd>
              </div>
            </dl>
            <Link href="/checkout" className="mt-5 block">
              <Button className="w-full" size="lg">
                Proceed to Checkout
              </Button>
            </Link>
            <Link
              href="/collections"
              className="mt-3 block text-center text-sm text-accent-dark hover:text-accent"
            >
              Continue shopping
            </Link>
          </aside>
        </div>
      )}
    </Container>
  );
}

function CartPageSkeleton() {
  return (
    <div className="mt-8 space-y-4" aria-hidden>
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="flex gap-4 border-b border-border py-5">
          <div className="h-24 w-24 shrink-0 animate-pulse rounded-control bg-black/5" />
          <div className="flex-1 space-y-2 py-1">
            <div className="h-4 w-2/3 animate-pulse rounded bg-black/5" />
            <div className="h-3 w-1/4 animate-pulse rounded bg-black/5" />
            <div className="h-9 w-28 animate-pulse rounded bg-black/5" />
          </div>
        </div>
      ))}
    </div>
  );
}
