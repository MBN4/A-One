import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Container } from "@/components/storefront/ui/Container";
import { JsonLd } from "@/components/storefront/JsonLd";
import { buildMetadata } from "@/lib/seo";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { getGroupedCollections } from "@/lib/storefront-data";
import type { Collection } from "@/components/storefront/lib/types";

export const revalidate = 300;

export const metadata: Metadata = buildMetadata({
  title: "All Collections",
  description: "Browse skincare, hair, body, makeup and K-Beauty categories and brands at Skin Store.",
  path: "/collections",
});

export default async function CollectionsIndexPage() {
  const grouped = await getGroupedCollections();
  const categories = [...grouped.category, ...grouped.custom];
  const brands = grouped.brand;

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Collections", path: "/collections" },
        ])}
      />
      <Container className="py-10">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Collections</h1>

        {categories.length > 0 && (
          <section className="mt-8">
            <h2 className="mb-4 text-lg font-semibold">Shop by Category</h2>
            <CollectionTileGrid items={categories} />
          </section>
        )}

        {brands.length > 0 && (
          <section className="mt-12">
            <h2 className="mb-4 text-lg font-semibold">Shop by Brand</h2>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {brands.map((b) => (
                <li key={b.id}>
                  <Link
                    href={`/collections/${b.slug}`}
                    className="flex h-16 items-center justify-center rounded-card border border-border bg-surface px-4 text-center text-sm font-medium hover:border-text-primary"
                  >
                    {b.title.replace(/\s*Collection$/i, "")}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {categories.length === 0 && brands.length === 0 && (
          <p className="mt-10 text-text-muted">No collections available yet.</p>
        )}
      </Container>
    </>
  );
}

function CollectionTileGrid({ items }: { items: Collection[] }) {
  return (
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {items.map((c) => (
        <li key={c.id}>
          <Link href={`/collections/${c.slug}`} className="group block">
            <div className="relative aspect-[4/3] overflow-hidden rounded-card bg-bg-offwhite-alt">
              {c.imageUrl && (
                <Image
                  src={c.imageUrl}
                  alt={c.title}
                  fill
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                />
              )}
            </div>
            <p className="mt-2 text-sm font-medium">{c.title}</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
