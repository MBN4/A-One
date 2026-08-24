"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Container } from "./ui/Container";
import { ProductGrid, ProductGridSkeleton } from "./ProductGrid";
import { useStore } from "./StoreProvider";
import { ApiError } from "./lib/api";
import type { ProductCard } from "./lib/types";

const SORTS = [
  { value: "relevance", label: "Relevance" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
];

/** Client-side sort of search results (the `/api/search` endpoint returns
 *  relevance order; price sorts are applied here). */
function sortItems(items: ProductCard[], sort: string): ProductCard[] {
  if (sort === "price_asc") return [...items].sort((a, b) => a.price - b.price);
  if (sort === "price_desc") return [...items].sort((a, b) => b.price - a.price);
  return items; // relevance (server order)
}

export function SearchResults() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const { collections } = useStore();

  const q = (params.get("q") ?? "").trim();
  const sort = params.get("sort") ?? "relevance";

  const [items, setItems] = React.useState<ProductCard[] | null>(null);
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    if (!q) {
      setItems([]);
      return;
    }
    setLoading(true);
    const controller = new AbortController();
    fetch(`/api/search?q=${encodeURIComponent(q)}`, {
      credentials: "include",
      signal: controller.signal,
    })
      .then(async (res) => {
        if (res.status === 429) {
          const retry = Number(res.headers.get("Retry-After") ?? 0);
          toast.error("Please slow down", {
            description: retry ? `Try again in ${retry}s.` : "Too many searches.",
          });
          throw new ApiError(429, "rate limited");
        }
        if (!res.ok) throw new ApiError(res.status, "search failed");
        return res.json() as Promise<{ items: ProductCard[] }>;
      })
      .then((data) => setItems(data.items))
      .catch((err) => {
        if (err?.name !== "AbortError") setItems((prev) => prev ?? []);
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [q]);

  const setSort = (value: string) => {
    const next = new URLSearchParams(params.toString());
    next.set("sort", value);
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  };

  const sorted = items ? sortItems(items, sort) : [];
  const suggestions = (collections?.category ?? []).slice(0, 6);

  return (
    <Container className="py-10">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
        {q ? <>Search results for “{q}”</> : "Search"}
      </h1>

      {q && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <p className="text-sm text-text-muted">
            {loading ? "Searching…" : `${sorted.length} ${sorted.length === 1 ? "result" : "results"}`}
          </p>
          <label className="flex items-center gap-2 text-sm">
            <span className="text-text-muted">Sort</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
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
      )}

      <div className="mt-8">
        {loading ? (
          <ProductGridSkeleton count={8} />
        ) : !q ? (
          <p className="text-text-muted">Type a search term to find products.</p>
        ) : sorted.length > 0 ? (
          <ProductGrid products={sorted} showCompare priorityCount={4} />
        ) : (
          <div className="flex flex-col items-center gap-4 py-12 text-center">
            <p className="text-lg font-medium">No results for “{q}”</p>
            <p className="text-sm text-text-muted">Try a different term, or explore a collection:</p>
            {suggestions.length > 0 && (
              <ul className="mt-2 flex flex-wrap justify-center gap-2">
                {suggestions.map((c) => (
                  <li key={c.id}>
                    <Link
                      href={`/collections/${c.slug}`}
                      className="rounded-control border border-border bg-surface px-3 py-1.5 text-sm hover:border-text-primary"
                    >
                      {c.title}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </Container>
  );
}
