"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { cn } from "@/components/ui/cn";
import { Price } from "./ui/Price";
import { Badge } from "./ui/Badge";
import { HeartIcon, EyeIcon } from "./ui/icons";
import { isOnSale } from "./lib/format";
import { useStore } from "./StoreProvider";
import { useCompare } from "./lib/compare-context";
import type { ProductCard as ProductCardDTO } from "./lib/types";

const IMAGE_SIZES =
  "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, (max-width: 1280px) 25vw, 300px";

const PLACEHOLDER =
  "data:image/svg+xml;charset=utf-8," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><rect width='100%' height='100%' fill='%23FAF8F4'/></svg>`
  );

export function ProductCard({
  product,
  showCompare = false,
  priority = false,
}: {
  product: ProductCardDTO;
  /** Show the compare checkbox (wired to the global compare list). */
  showCompare?: boolean;
  /** Set on the first row of above-the-fold grids to preload the LCP image. */
  priority?: boolean;
}) {
  const { isWishlisted, toggleWishlist, openQuickView } = useStore();
  const compare = useCompare();
  const compareChecked = compare.has(product.slug);
  const onSale = isOnSale(product.price, product.compareAtPrice);
  const soldOut = product.status === "SOLD_OUT";
  const wished = isWishlisted(product.id);

  const primary = product.image?.url ?? PLACEHOLDER;
  const hover = product.hoverImage?.url ?? null;
  const alt = product.image?.alt ?? `${product.brand?.name ? product.brand.name + " " : ""}${product.title}`;
  const href = `/products/${product.slug}`;

  return (
    <article className="group relative flex flex-col">
      {/* Media */}
      <div className="relative aspect-square overflow-hidden rounded-card bg-bg-offwhite-alt">
        <Link href={href} aria-label={product.title} className="block h-full w-full">
          <Image
            src={primary}
            alt={alt}
            fill
            sizes={IMAGE_SIZES}
            priority={priority}
            className={cn(
              "object-cover transition-opacity duration-300",
              hover ? "group-hover:opacity-0" : ""
            )}
          />
          {hover && (
            <Image
              src={hover}
              alt=""
              aria-hidden
              fill
              sizes={IMAGE_SIZES}
              className="object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            />
          )}
        </Link>

        {/* Badges */}
        <div className="pointer-events-none absolute left-2 top-2 flex flex-col gap-1">
          {onSale && <Badge tone="sale">Sale</Badge>}
          {soldOut && <Badge tone="neutral">Sold out</Badge>}
        </div>

        {/* Wishlist */}
        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-pressed={wished}
          aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}
          className={cn(
            "absolute right-2 top-2 grid h-9 w-9 place-items-center rounded-full bg-surface/90 shadow-sm transition-colors",
            "hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
            wished ? "text-sale" : "text-text-primary"
          )}
        >
          <HeartIcon filled={wished} />
        </button>

        {/* Quick view (modal wired in Step 9) */}
        <button
          type="button"
          onClick={() => openQuickView(product.slug)}
          className={cn(
            "absolute inset-x-2 bottom-2 flex h-10 items-center justify-center gap-2 rounded-control",
            "bg-button-dark/95 text-sm font-medium text-white opacity-0 transition-opacity",
            "hover:bg-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
            "group-hover:opacity-100 focus-visible:opacity-100"
          )}
        >
          <EyeIcon width={16} height={16} />
          Quick view
        </button>
      </div>

      {/* Details */}
      <div className="mt-3 flex flex-1 flex-col gap-1">
        {product.brand && (
          <span className="text-xs uppercase tracking-wide text-text-muted">
            {product.brand.name}
          </span>
        )}
        <h3 className="text-sm font-medium leading-snug text-text-primary">
          <Link href={href} className="line-clamp-2 hover:text-accent-dark">
            {product.title}
          </Link>
        </h3>
        <Price
          price={product.price}
          compareAtPrice={product.compareAtPrice}
          size="sm"
          className="mt-0.5"
        />

        {showCompare && (
          <label className="mt-1 inline-flex cursor-pointer items-center gap-1.5 text-xs text-text-muted">
            <input
              type="checkbox"
              checked={compareChecked}
              onChange={() => compare.toggle(product.slug)}
              className="h-3.5 w-3.5 rounded border-border accent-accent"
            />
            Compare
          </label>
        )}
      </div>
    </article>
  );
}
