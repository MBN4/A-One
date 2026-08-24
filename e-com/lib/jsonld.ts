import { siteConfig } from "./seo";

/** Absolute URL helper for structured-data `@id` / `url` / `item` fields. */
export function absoluteUrl(path: string): string {
  return new URL(path, siteConfig.url).toString();
}

type Json = Record<string, unknown>;

/** Drop null/undefined/empty-array fields so JSON-LD never carries blanks. */
function clean<T extends Json>(obj: T): T {
  const out: Json = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === null || v === undefined) continue;
    if (Array.isArray(v) && v.length === 0) continue;
    out[k] = v;
  }
  return out as T;
}

const AVAILABILITY: Record<string, string> = {
  ACTIVE: "https://schema.org/InStock",
  SOLD_OUT: "https://schema.org/OutOfStock",
  DRAFT: "https://schema.org/OutOfStock",
};

export function productJsonLd(p: {
  slug: string;
  title: string;
  description: string | null;
  price: number; // paisa
  status: string;
  sku: string | null;
  images: { url: string }[];
  brand: { name: string } | null;
}): Json {
  return clean({
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.title,
    description: p.description
      ? p.description.replace(/<[^>]*>/g, "").slice(0, 5000) || undefined
      : undefined,
    image: p.images.map((i) => i.url),
    sku: p.sku ?? undefined,
    brand: p.brand ? { "@type": "Brand", name: p.brand.name } : undefined,
    offers: clean({
      "@type": "Offer",
      url: absoluteUrl(`/products/${p.slug}`),
      priceCurrency: "PKR",
      // schema.org wants a plain decimal number in the major currency unit.
      price: (p.price / 100).toFixed(2),
      availability: AVAILABILITY[p.status] ?? "https://schema.org/InStock",
    }),
  });
}

export function breadcrumbJsonLd(
  crumbs: { name: string; path: string }[]
): Json {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: absoluteUrl(c.path),
    })),
  };
}

export function faqJsonLd(items: { q: string; a: string }[]): Json {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

export function organizationJsonLd(): Json {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: siteConfig.name,
    url: siteConfig.url,
    logo: absoluteUrl("/og-image.png"),
  };
}

export function websiteJsonLd(): Json {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteConfig.name,
    url: siteConfig.url,
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: absoluteUrl("/search?q={search_term_string}"),
      },
      "query-input": "required name=search_term_string",
    },
  };
}
