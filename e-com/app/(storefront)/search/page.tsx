import type { Metadata } from "next";
import { Suspense } from "react";
import { SearchResults } from "@/components/storefront/SearchResults";
import { Container } from "@/components/storefront/ui/Container";
import { ProductGridSkeleton } from "@/components/storefront/ProductGrid";
import { buildMetadata } from "@/lib/seo";

// Search result pages are thin/duplicate content — standard practice is to
// keep them out of the index while still allowing crawlers to follow links
// (hence robots overridden to follow:true below, rather than buildMetadata's
// noIndex default of follow:false).
export const metadata: Metadata = {
  ...buildMetadata({
    title: "Search",
    description: "Search Skin Store for skincare, hair care, makeup, K-Beauty and fragrances.",
    path: "/search",
  }),
  robots: { index: false, follow: true },
};

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <Container className="py-10">
          <div className="h-8 w-48 animate-pulse rounded bg-black/5" />
          <div className="mt-8">
            <ProductGridSkeleton count={8} />
          </div>
        </Container>
      }
    >
      <SearchResults />
    </Suspense>
  );
}
