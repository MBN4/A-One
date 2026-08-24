import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Container } from "@/components/storefront/ui/Container";
import { HeroSlider } from "@/components/storefront/HeroSlider";
import { ProductGrid } from "@/components/storefront/ProductGrid";
import { SectionHeading } from "@/components/storefront/SectionHeading";
import { FaqAccordion, type FaqItem } from "@/components/storefront/FaqAccordion";
import { JsonLd } from "@/components/storefront/JsonLd";
import { buildMetadata, siteConfig } from "@/lib/seo";
import { organizationJsonLd, websiteJsonLd, faqJsonLd } from "@/lib/jsonld";
import {
  getActiveBanners,
  getGroupedCollections,
  getNewestProducts,
  getCollectionProducts,
} from "@/lib/storefront-data";

export const revalidate = 300; // ISR — 5 min

export const metadata: Metadata = buildMetadata({
  // Home uses the site default title (no page prefix); refine the description.
  description: siteConfig.description,
  path: "/",
});

const FAQS: FaqItem[] = [
  {
    q: "Are all your products 100% authentic?",
    a: "Yes. Every product is sourced directly from the brand or an authorised distributor. We never sell counterfeits.",
  },
  {
    q: "How long does delivery take?",
    a: "Orders are dispatched within 24–48 hours and typically arrive in 2–4 working days across Pakistan. Cash on delivery is available nationwide.",
  },
  {
    q: "Do you accept returns?",
    a: "Unopened products can be returned within 7 days of delivery. See our Refund Policy for full details.",
  },
  {
    q: "What payment methods do you support?",
    a: "Cash on Delivery, JazzCash and EasyPaisa. Card payments are coming soon.",
  },
];

export default async function HomePage() {
  const [banners, grouped, popular, newArrivals] = await Promise.all([
    getActiveBanners(),
    getGroupedCollections(),
    getNewestProducts(8, 1),
    getNewestProducts(8, 2),
  ]);

  // Trending: prefer a custom "trending" collection, else K-Beauty, else newest.
  const trendingCollection =
    grouped.custom.find((c) => /trend|popular|best|feature/i.test(c.slug)) ??
    grouped.custom[0] ??
    null;
  const trending = trendingCollection
    ? await getCollectionProducts(trendingCollection.slug, 8)
    : popular;

  const categoryTiles = grouped.category.slice(0, 6);

  return (
    <>
      <JsonLd
        data={[
          organizationJsonLd(),
          websiteJsonLd(),
          // The home FAQ section is the canonical FAQ surface for the site.
          faqJsonLd(FAQS.map((f) => ({ q: f.q, a: f.a }))),
        ]}
      />

      {/* Hero */}
      <Container className="py-6">
        <h1 className="sr-only">
          {siteConfig.name} — authentic beauty & skincare in Pakistan
        </h1>
        <HeroSlider banners={banners} />
      </Container>

      {/* Shop by Collection */}
      {categoryTiles.length > 0 && (
        <section className="bg-bg-offwhite-alt py-12">
          <Container>
            <SectionHeading title="Shop by Collection" href="/collections" />
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {categoryTiles.map((c) => (
                <li key={c.id}>
                  <Link href={`/collections/${c.slug}`} className="group block">
                    <div className="relative aspect-square overflow-hidden rounded-card bg-surface">
                      {c.imageUrl && (
                        <Image
                          src={c.imageUrl}
                          alt={c.title}
                          fill
                          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw"
                          className="object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      )}
                    </div>
                    <p className="mt-2 text-center text-sm font-medium">{c.title}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </Container>
        </section>
      )}

      {/* Popular Products */}
      {popular.length > 0 && (
        <section className="py-12">
          <Container>
            <SectionHeading title="Popular Products" href="/collections" />
            <ProductGrid products={popular} priorityCount={0} />
          </Container>
        </section>
      )}

      {/* New Arrivals */}
      {newArrivals.length > 0 && (
        <section className="bg-bg-offwhite-alt py-12">
          <Container>
            <SectionHeading title="New Arrivals" href="/collections" />
            <ProductGrid products={newArrivals} />
          </Container>
        </section>
      )}

      {/* Trending */}
      {trending.length > 0 && (
        <section className="py-12">
          <Container>
            <SectionHeading
              title={trendingCollection ? trendingCollection.title : "Trending"}
              href={trendingCollection ? `/collections/${trendingCollection.slug}` : "/collections"}
            />
            <ProductGrid products={trending} />
          </Container>
        </section>
      )}

      {/* FAQ */}
      <section className="bg-bg-offwhite-alt py-12">
        <Container>
          <SectionHeading title="Frequently Asked Questions" />
          <FaqAccordion items={FAQS} />
        </Container>
      </section>
    </>
  );
}
