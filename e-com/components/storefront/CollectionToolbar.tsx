"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Brand } from "./lib/types";

const SORTS = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
];

/**
 * Sort + (optional) brand filter. Both update the URL query string — real,
 * shareable, crawlable URLs — and reset `page` to 1. The server component
 * re-renders with the new params (SSR), so no client data-fetching here.
 */
export function CollectionToolbar({
  total,
  brands,
}: {
  total: number;
  /** When provided (category pages), shows a brand filter dropdown. */
  brands?: Brand[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const sort = params.get("sort") ?? "newest";
  const brand = params.get("brand") ?? "";

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete("page"); // any filter/sort change returns to page 1
    router.push(`${pathname}?${next.toString()}`, { scroll: false });
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
      <p className="text-sm text-text-muted">
        {total} {total === 1 ? "product" : "products"}
      </p>

      <div className="flex flex-wrap items-center gap-3">
        {brands && brands.length > 0 && (
          <label className="flex items-center gap-2 text-sm">
            <span className="text-text-muted">Brand</span>
            <select
              value={brand}
              onChange={(e) => update("brand", e.target.value)}
              className="h-10 rounded-control border border-border bg-surface px-3 text-sm outline-none focus:border-accent"
            >
              <option value="">All brands</option>
              {brands.map((b) => (
                <option key={b.id} value={b.slug}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>
        )}

        <label className="flex items-center gap-2 text-sm">
          <span className="text-text-muted">Sort</span>
          <select
            value={sort}
            onChange={(e) => update("sort", e.target.value)}
            className="h-10 rounded-control border border-border bg-surface px-3 text-sm outline-none focus:border-accent"
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
}
