import { ProductCard } from "./ProductCard";
import type { ProductCard as ProductCardDTO } from "./lib/types";

const GRID =
  "grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4";

/** Responsive product grid (2 cols mobile → 3 tablet → 4 desktop). */
export function ProductGrid({
  products,
  showCompare = false,
  priorityCount = 0,
}: {
  products: ProductCardDTO[];
  showCompare?: boolean;
  /** Number of leading cards to mark as priority (above-the-fold LCP). */
  priorityCount?: number;
}) {
  return (
    <div className={GRID}>
      {products.map((p, i) => (
        <ProductCard
          key={p.id}
          product={p}
          priority={i < priorityCount}
          showCompare={showCompare}
        />
      ))}
    </div>
  );
}

/** Skeleton placeholder grid to reserve layout space while products load. */
export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className={GRID} aria-hidden>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex flex-col">
          <div className="aspect-square animate-pulse rounded-card bg-black/5" />
          <div className="mt-3 h-3 w-1/3 animate-pulse rounded bg-black/5" />
          <div className="mt-2 h-4 w-4/5 animate-pulse rounded bg-black/5" />
          <div className="mt-2 h-4 w-1/2 animate-pulse rounded bg-black/5" />
        </div>
      ))}
    </div>
  );
}
