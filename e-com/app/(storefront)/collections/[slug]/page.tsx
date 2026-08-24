import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/storefront/ui/Container";
import { ProductGrid } from "@/components/storefront/ProductGrid";
import { CollectionToolbar } from "@/components/storefront/CollectionToolbar";
import { Pagination } from "@/components/storefront/Pagination";
import { JsonLd } from "@/components/storefront/JsonLd";
import { buildMetadata } from "@/lib/seo";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { getCollection, getBrands, getGroupedCollections } from "@/lib/storefront-data";

export const revalidate = 120; // ISR — 2 min

type SearchParams = { sort?: string; page?: string; brand?: string };

/** Pre-render all known collections at build; the long tail is ISR-generated. */
export async function generateStaticParams() {
  try {
    const grouped = await getGroupedCollections();
    return [...grouped.category, ...grouped.custom, ...grouped.brand].map((c) => ({
      slug: c.slug,
    }));
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const data = await getCollection(params.slug);
  if (!data) return buildMetadata({ title: "Collection not found", noIndex: true });

  const c = data.collection;
  const title = c.metaTitle || c.title;
  const description =
    c.metaDescription ||
    c.description ||
    `Shop ${c.title} at Skin Store — authentic products with cash on delivery across Pakistan.`;

  // Canonical is the CLEAN collection URL (no ?sort= / ?page=) so paginated and
  // sorted variants don't create duplicate-content signals. See CLAUDE.md.
  return buildMetadata({ title, description, path: `/collections/${c.slug}` });
}

export default async function CollectionDetailPage({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: SearchParams;
}) {
  const data = await getCollection(params.slug, {
    sort: searchParams.sort,
    page: searchParams.page,
    brand: searchParams.brand,
  });
  if (!data) notFound();

  const { collection, products } = data;
  const isCategory = collection.type === "CATEGORY";
  const brands = isCategory ? await getBrands() : [];

  // Preserve sort/brand across pagination links.
  const makeHref = (page: number) => {
    const sp = new URLSearchParams();
    if (searchParams.sort) sp.set("sort", searchParams.sort);
    if (searchParams.brand) sp.set("brand", searchParams.brand);
    if (page > 1) sp.set("page", String(page));
    const qs = sp.toString();
    return `/collections/${collection.slug}${qs ? `?${qs}` : ""}`;
  };

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: collection.title, path: `/collections/${collection.slug}` },
        ])}
      />

      {/* Header */}
      <section className="border-b border-border bg-bg-offwhite-alt">
        <Container className="py-8">
          <nav aria-label="Breadcrumb" className="mb-3 text-sm text-text-muted">
            <Link href="/" className="hover:text-text-primary">
              Home
            </Link>
            <span className="mx-2">/</span>
            <span className="text-text-primary">{collection.title}</span>
          </nav>

          <div className="flex flex-col gap-4 md:flex-row md:items-center">
            {collection.imageUrl && (
              <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-card bg-surface">
                <Image
                  src={collection.imageUrl}
                  alt={collection.title}
                  fill
                  sizes="96px"
                  className="object-cover"
                />
              </div>
            )}
            <div>
              <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                {collection.title}
              </h1>
              {collection.description && (
                <p className="mt-2 max-w-2xl text-sm text-text-muted">
                  {collection.description}
                </p>
              )}
            </div>
          </div>
        </Container>
      </section>

      {/* Products */}
      <Container className="py-8">
        <CollectionToolbar total={products.total} brands={isCategory ? brands : undefined} />

        {products.items.length === 0 ? (
          <div className="py-20 text-center">
            <p className="text-lg font-medium">No products found</p>
            <p className="mt-2 text-sm text-text-muted">
              {searchParams.brand
                ? "Try clearing the brand filter."
                : "Check back soon — new stock arrives regularly."}
            </p>
            <Link
              href={`/collections/${collection.slug}`}
              className="mt-4 inline-block text-sm font-medium text-accent-dark hover:text-accent"
            >
              Reset filters
            </Link>
          </div>
        ) : (
          <div className="mt-6">
            <ProductGrid products={products.items} priorityCount={4} />
            <Pagination
              page={products.page}
              totalPages={products.totalPages}
              makeHref={makeHref}
            />
          </div>
        )}
      </Container>
    </>
  );
}
