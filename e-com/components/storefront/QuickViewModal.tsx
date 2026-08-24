"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { Overlay, OverlayHeader } from "./ui/Overlay";
import { Button } from "./ui/Button";
import { Price } from "./ui/Price";
import { Badge } from "./ui/Badge";
import { QtyStepper } from "./CartDrawer";
import { useStore } from "./StoreProvider";
import { useCart } from "./lib/cart-context";
import { isOnSale } from "./lib/format";

interface QuickViewProduct {
  id: string;
  slug: string;
  title: string;
  price: number;
  compareAtPrice: number | null;
  status: string;
  brand: { slug: string; name: string } | null;
  images: { url: string; alt: string | null }[];
  variants: { id: string; title: string; price: number; stock: number }[];
}

export function QuickViewModal() {
  const { quickViewSlug, closeQuickView } = useStore();
  const { addItem } = useCart();
  const open = quickViewSlug !== null;

  const [product, setProduct] = React.useState<QuickViewProduct | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState(false);
  const [active, setActive] = React.useState(0);
  const [variantId, setVariantId] = React.useState("");
  const [qty, setQty] = React.useState(1);

  React.useEffect(() => {
    if (!quickViewSlug) return;
    setProduct(null);
    setError(false);
    setActive(0);
    setQty(1);
    setLoading(true);
    const controller = new AbortController();
    fetch(`/api/products/${quickViewSlug}`, {
      credentials: "include",
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) throw new Error("not ok");
        const { product } = (await res.json()) as { product: QuickViewProduct };
        setProduct(product);
        setVariantId(product.variants[0]?.id ?? "");
      })
      .catch((err) => {
        if (err?.name !== "AbortError") setError(true);
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [quickViewSlug]);

  const soldOut =
    product?.status === "SOLD_OUT" ||
    (product?.variants.length ? product.variants.every((v) => v.stock <= 0) : false);

  return (
    <Overlay open={open} onClose={closeQuickView} side="center" label="Quick view" className="overflow-hidden">
      <OverlayHeader title="Quick view" onClose={closeQuickView} />
      <div className="overflow-y-auto p-5">
        {loading && <QuickViewSkeleton />}
        {error && !loading && (
          <p className="py-10 text-center text-sm text-text-muted">
            Could not load this product. Please try again.
          </p>
        )}
        {product && !loading && (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {/* Gallery */}
            <div>
              <div className="relative aspect-square overflow-hidden rounded-card bg-bg-offwhite-alt">
                {product.images[active]?.url && (
                  <Image
                    src={product.images[active].url}
                    alt={product.images[active].alt ?? product.title}
                    fill
                    sizes="(max-width: 640px) 90vw, 300px"
                    className="object-cover"
                  />
                )}
              </div>
              {product.images.length > 1 && (
                <div className="mt-2 flex gap-2">
                  {product.images.slice(0, 5).map((img, i) => (
                    <button
                      key={i}
                      type="button"
                      aria-label={`Image ${i + 1}`}
                      aria-current={i === active}
                      onClick={() => setActive(i)}
                      className={`relative h-12 w-12 overflow-hidden rounded border ${
                        i === active ? "border-text-primary" : "border-border"
                      }`}
                    >
                      <Image src={img.url} alt="" fill sizes="48px" className="object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Info */}
            <div>
              {product.brand && (
                <p className="text-xs uppercase tracking-wide text-text-muted">{product.brand.name}</p>
              )}
              <h3 className="mt-1 text-lg font-semibold leading-snug">{product.title}</h3>
              <div className="mt-2 flex items-center gap-2">
                <Price price={product.price} compareAtPrice={product.compareAtPrice} />
                {isOnSale(product.price, product.compareAtPrice) && <Badge tone="sale">Sale</Badge>}
              </div>

              {product.variants.length > 0 && (
                <div className="mt-4">
                  <label htmlFor="qv-variant" className="mb-1 block text-sm font-medium">
                    Size / Option
                  </label>
                  <select
                    id="qv-variant"
                    value={variantId}
                    onChange={(e) => setVariantId(e.target.value)}
                    className="h-10 w-full rounded-control border border-border bg-surface px-3 text-sm outline-none focus:border-accent"
                  >
                    {product.variants.map((v) => (
                      <option key={v.id} value={v.id} disabled={v.stock <= 0}>
                        {v.title}
                        {v.stock <= 0 ? " — Out of stock" : ""}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="mt-4 flex items-center gap-3">
                <QtyStepper qty={qty} onChange={setQty} />
                <Button
                  className="flex-1"
                  disabled={soldOut}
                  onClick={() => {
                    addItem(product.id, qty);
                    closeQuickView();
                  }}
                >
                  {soldOut ? "Sold out" : "Add to cart"}
                </Button>
              </div>

              <Link
                href={`/products/${product.slug}`}
                onClick={closeQuickView}
                className="mt-4 inline-block text-sm font-medium text-accent-dark hover:text-accent"
              >
                View full details →
              </Link>
            </div>
          </div>
        )}
      </div>
    </Overlay>
  );
}

function QuickViewSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2" aria-hidden>
      <div className="aspect-square animate-pulse rounded-card bg-black/5" />
      <div className="space-y-3 py-2">
        <div className="h-3 w-1/3 animate-pulse rounded bg-black/5" />
        <div className="h-5 w-3/4 animate-pulse rounded bg-black/5" />
        <div className="h-5 w-1/2 animate-pulse rounded bg-black/5" />
        <div className="h-10 w-full animate-pulse rounded bg-black/5" />
      </div>
    </div>
  );
}
