"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { Overlay, OverlayHeader } from "./ui/Overlay";
import { Button } from "./ui/Button";
import { Price } from "./ui/Price";
import { CloseIcon } from "./ui/icons";
import { useCompare } from "./lib/compare-context";
import { useCart } from "./lib/cart-context";

interface CompareProduct {
  id: string;
  slug: string;
  title: string;
  price: number;
  compareAtPrice: number | null;
  status: string;
  brand: { name: string } | null;
  images: { url: string; alt: string | null }[];
  variants: { id: string; title: string; stock: number }[];
}

export function CompareDrawer() {
  const { ids, count, isOpen, open, close, remove, clear } = useCompare();
  const { addItem } = useCart();
  const [products, setProducts] = React.useState<CompareProduct[]>([]);
  const [loading, setLoading] = React.useState(false);

  // Fetch full detail for each compared slug when the drawer opens or list changes.
  React.useEffect(() => {
    if (!isOpen || ids.length === 0) return;
    setLoading(true);
    const controller = new AbortController();
    Promise.all(
      ids.map((slug) =>
        fetch(`/api/products/${slug}`, { credentials: "include", signal: controller.signal })
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => (d?.product ?? null) as CompareProduct | null)
          .catch(() => null)
      )
    )
      .then((rows) => setProducts(rows.filter(Boolean) as CompareProduct[]))
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [isOpen, ids]);

  return (
    <>
      {/* Floating trigger — appears when ≥2 products are selected. */}
      {count >= 2 && !isOpen && (
        <div className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2">
          <Button onClick={open} className="shadow-drawer">
            Compare ({count})
          </Button>
        </div>
      )}

      <Overlay open={isOpen} onClose={close} side="bottom" label="Compare products">
        <OverlayHeader title={`Compare (${count})`} onClose={close}>
          <button
            type="button"
            onClick={clear}
            className="text-sm text-text-muted underline hover:text-sale"
          >
            Clear all
          </button>
        </OverlayHeader>

        <div className="overflow-auto p-4">
          {loading && products.length === 0 ? (
            <p className="py-10 text-center text-sm text-text-muted">Loading comparison…</p>
          ) : products.length === 0 ? (
            <p className="py-10 text-center text-sm text-text-muted">No products to compare.</p>
          ) : (
            <div
              className="grid gap-4"
              style={{ gridTemplateColumns: `repeat(${products.length}, minmax(180px, 1fr))` }}
            >
              {products.map((p) => (
                <div key={p.id} className="rounded-card border border-border p-3">
                  <div className="relative">
                    <div className="relative aspect-square overflow-hidden rounded-control bg-bg-offwhite-alt">
                      {p.images[0]?.url && (
                        <Image
                          src={p.images[0].url}
                          alt={p.images[0].alt ?? p.title}
                          fill
                          sizes="200px"
                          className="object-cover"
                        />
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => remove(p.slug)}
                      aria-label={`Remove ${p.title} from compare`}
                      className="absolute right-1 top-1 grid h-7 w-7 place-items-center rounded-full bg-surface/90 shadow-sm hover:bg-surface"
                    >
                      <CloseIcon width={14} height={14} />
                    </button>
                  </div>

                  {p.brand && (
                    <p className="mt-2 text-xs uppercase tracking-wide text-text-muted">{p.brand.name}</p>
                  )}
                  <Link
                    href={`/products/${p.slug}`}
                    onClick={close}
                    className="mt-1 line-clamp-2 block text-sm font-medium hover:text-accent-dark"
                  >
                    {p.title}
                  </Link>

                  <dl className="mt-3 space-y-2 text-xs">
                    <Row label="Price">
                      <Price price={p.price} compareAtPrice={p.compareAtPrice} size="sm" showPercent={false} />
                    </Row>
                    <Row label="Availability">
                      <span className={p.status === "SOLD_OUT" ? "text-sale" : "text-text-primary"}>
                        {p.status === "SOLD_OUT" ? "Out of stock" : "In stock"}
                      </span>
                    </Row>
                    <Row label="Options">
                      <span>
                        {p.variants.length ? p.variants.map((v) => v.title).join(", ") : "—"}
                      </span>
                    </Row>
                  </dl>

                  <Button
                    size="sm"
                    className="mt-3 w-full"
                    disabled={p.status === "SOLD_OUT"}
                    onClick={() => addItem(p.id, 1)}
                  >
                    {p.status === "SOLD_OUT" ? "Sold out" : "Add to cart"}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </Overlay>
    </>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2 border-t border-border pt-2">
      <dt className="text-text-muted">{label}</dt>
      <dd className="text-right">{children}</dd>
    </div>
  );
}
