import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/storefront/ui/Container";
import { Price } from "@/components/storefront/ui/Price";
import { Badge } from "@/components/storefront/ui/Badge";
import { ProductGallery } from "@/components/storefront/ProductGallery";
import { ProductBuyBox } from "@/components/storefront/ProductBuyBox";
import { ProductGrid } from "@/components/storefront/ProductGrid";
import { SectionHeading } from "@/components/storefront/SectionHeading";
import { JsonLd } from "@/components/storefront/JsonLd";
import { buildMetadata, siteConfig } from "@/lib/seo";
import { productJsonLd, breadcrumbJsonLd } from "@/lib/jsonld";
import { isOnSale } from "@/components/storefront/lib/format";
import { getProduct, getProductSlugs } from "@/lib/storefront-data";

export const revalidate = 120; // ISR — 2 min

export async function generateStaticParams() {
  try {
    const slugs = await getProductSlugs();
    return slugs.map((slug) => ({ slug }));
  } catch {
    return [];
  }
}

function plainText(html: string | null): string {
  return html ? html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim() : "";
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const product = await getProduct(params.slug);
  if (!product) return buildMetadata({ title: "Product not found", noIndex: true });

  const title = product.metaTitle || product.title;
  const description =
    product.metaDescription ||
    plainText(product.description).slice(0, 160) ||
    `Buy ${product.title} at ${siteConfig.name}.`;
  const image = product.images[0]?.url;

  const base = buildMetadata({
    title,
    description,
    path: `/products/${product.slug}`,
    image,
  });

  // Product-specific OG price/availability tags (rupees, PKR).
  return {
    ...base,
    other: {
      "product:price:amount": (product.price / 100).toFixed(2),
      "product:price:currency": "PKR",
      "product:availability": product.status === "SOLD_OUT" ? "out of stock" : "in stock",
    },
  };
}

export default async function ProductDetailPage({ params }: { params: { slug: string } }) {
  const product = await getProduct(params.slug);
  if (!product) notFound();

  const primaryCollection = product.collections[0] ?? null;
  const onSale = isOnSale(product.price, product.compareAtPrice);

  const crumbs = [
    { name: "Home", path: "/" },
    ...(primaryCollection
      ? [{ name: primaryCollection.title, path: `/collections/${primaryCollection.slug}` }]
      : []),
    { name: product.title, path: `/products/${product.slug}` },
  ];

  return (
    <>
      <JsonLd
        data={[
          productJsonLd({
            slug: product.slug,
            title: product.title,
            description: product.description,
            price: product.price,
            status: product.status,
            sku: product.sku,
            images: product.images,
            brand: product.brand,
          }),
          breadcrumbJsonLd(crumbs),
        ]}
      />

      <Container className="py-8">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-6 text-sm text-text-muted">
          {crumbs.map((c, i) => (
            <span key={c.path}>
              {i > 0 && <span className="mx-2">/</span>}
              {i < crumbs.length - 1 ? (
                <Link href={c.path} className="hover:text-text-primary">
                  {c.name}
                </Link>
              ) : (
                <span className="text-text-primary">{c.name}</span>
              )}
            </span>
          ))}
        </nav>

        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:gap-12">
          {/* Gallery */}
          <ProductGallery images={product.images} title={product.title} />

          {/* Info */}
          <div>
            {product.brand && (
              <Link
                href={`/collections/brand-${product.brand.slug}`}
                className="text-sm font-medium uppercase tracking-wide text-text-muted hover:text-accent-dark"
              >
                {product.brand.name}
              </Link>
            )}
            <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
              {product.title}
            </h1>

            <div className="mt-3 flex items-center gap-3">
              <Price price={product.price} compareAtPrice={product.compareAtPrice} size="lg" />
              {onSale && <Badge tone="sale">Sale</Badge>}
            </div>

            {product.sku && (
              <p className="mt-2 text-xs text-text-muted">SKU: {product.sku}</p>
            )}

            <div className="mt-6 border-t border-border pt-6">
              <ProductBuyBox
                productId={product.id}
                status={product.status}
                variants={product.variants}
              />
            </div>

            {/* Description */}
            {product.description && (
              <div className="mt-8 border-t border-border pt-6">
                <h2 className="mb-3 text-lg font-semibold">Description</h2>
                <div
                  className="space-y-3 text-sm leading-relaxed text-text-muted [&_a]:text-accent-dark [&_a]:underline [&_li]:ml-5 [&_li]:list-disc [&_strong]:text-text-primary"
                  // Content is sanitized server-side (Step 5 on write + re-sanitized in getProduct).
                  dangerouslySetInnerHTML={{ __html: product.description }}
                />
              </div>
            )}
          </div>
        </div>

        {/* Related */}
        {product.related.length > 0 && (
          <section className="mt-16">
            <SectionHeading title="You may also like" as="h2" />
            <ProductGrid products={product.related} />
          </section>
        )}
      </Container>
    </>
  );
}
