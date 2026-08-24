"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { Container } from "@/components/storefront/ui/Container";
import { Button } from "@/components/storefront/ui/Button";
import { Price } from "@/components/storefront/ui/Price";
import { ProductGridSkeleton } from "@/components/storefront/ProductGrid";
import { storefrontApi } from "@/components/storefront/lib/api";
import { useStore } from "@/components/storefront/StoreProvider";
import { useCart } from "@/components/storefront/lib/cart-context";
import type { ProductCard } from "@/components/storefront/lib/types";

export default function WishlistPage() {
  const { refreshWishlist } = useStore();
  const { addItem } = useCart();
  const [items, setItems] = React.useState<ProductCard[] | null>(null);
  const [guest, setGuest] = React.useState(false);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let alive = true;
    storefrontApi.wishlist
      .list()
      .then((list) => {
        if (!alive) return;
        if (list === null) setGuest(true);
        else setItems(list);
      })
      .catch(() => alive && setItems([]))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  async function remove(productId: string) {
    // Optimistic removal + badge refresh.
    setItems((prev) => prev?.filter((p) => p.id !== productId) ?? prev);
    await storefrontApi.wishlist.remove(productId).catch(() => null);
    refreshWishlist();
  }

  return (
    <Container className="py-10">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">My Wishlist</h1>

      {loading ? (
        <div className="mt-8">
          <ProductGridSkeleton count={4} />
        </div>
      ) : guest ? (
        <div className="mt-16 flex flex-col items-center gap-4 text-center">
          <p className="text-lg font-medium">Sign in to view your wishlist</p>
          <p className="text-sm text-text-muted">Your saved items are tied to your account.</p>
          <Link href="/account/login?next=/account/wishlist">
            <Button>Log in</Button>
          </Link>
        </div>
      ) : !items || items.length === 0 ? (
        <div className="mt-16 flex flex-col items-center gap-4 text-center">
          <p className="text-lg font-medium">Your wishlist is empty</p>
          <p className="text-sm text-text-muted">Tap the heart on any product to save it here.</p>
          <Link href="/collections">
            <Button>Browse products</Button>
          </Link>
        </div>
      ) : (
        <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((p) => (
            <li key={p.id} className="flex flex-col">
              <Link
                href={`/products/${p.slug}`}
                className="relative aspect-square overflow-hidden rounded-card bg-bg-offwhite-alt"
              >
                {p.image?.url && (
                  <Image
                    src={p.image.url}
                    alt={p.image.alt ?? p.title}
                    fill
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                    className="object-cover"
                  />
                )}
              </Link>
              <div className="mt-3 flex flex-1 flex-col gap-1">
                {p.brand && (
                  <span className="text-xs uppercase tracking-wide text-text-muted">{p.brand.name}</span>
                )}
                <Link href={`/products/${p.slug}`} className="line-clamp-2 text-sm font-medium hover:text-accent-dark">
                  {p.title}
                </Link>
                <Price price={p.price} compareAtPrice={p.compareAtPrice} size="sm" className="mt-0.5" />
                <div className="mt-2 flex items-center gap-2">
                  <Button
                    size="sm"
                    className="flex-1"
                    disabled={p.status === "SOLD_OUT"}
                    onClick={() => addItem(p.id, 1)}
                  >
                    {p.status === "SOLD_OUT" ? "Sold out" : "Add to cart"}
                  </Button>
                  <button
                    type="button"
                    onClick={() => remove(p.id)}
                    className="text-xs text-text-muted underline hover:text-sale"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Container>
  );
}
