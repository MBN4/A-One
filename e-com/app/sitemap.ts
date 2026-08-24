import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/seo";
import { getProductEntries, getCollectionEntries, getPageEntries } from "@/server/services/sitemap";

export const revalidate = 300; // ISR — 5 min

function abs(path: string): string {
  return new URL(path, siteConfig.url).toString();
}

/**
 * DB-driven sitemap. Excludes every `noindex` route (search, account/**,
 * checkout/**, cart, auth pages) — those are intentionally left out below
 * rather than fetched and filtered. See `server/services/sitemap.ts` for the
 * batching strategy and the >5,000-product chunking threshold.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [
    { url: abs("/"), lastModified: new Date(), changeFrequency: "daily", priority: 1 },
    { url: abs("/collections"), lastModified: new Date(), changeFrequency: "daily", priority: 0.8 },
  ];

  try {
    const products = await getProductEntries();
    for (const p of products) {
      entries.push({
        url: abs(`/products/${p.slug}`),
        lastModified: p.updatedAt,
        changeFrequency: "weekly",
        priority: 0.9,
      });
    }
  } catch (err) {
    console.error("[sitemap] product read failed:", (err as Error)?.message);
  }

  try {
    const collections = await getCollectionEntries();
    for (const c of collections) {
      entries.push({
        url: abs(`/collections/${c.slug}`),
        lastModified: c.createdAt,
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }
  } catch (err) {
    console.error("[sitemap] collection read failed:", (err as Error)?.message);
  }

  try {
    const pages = await getPageEntries();
    for (const p of pages) {
      entries.push({
        url: abs(`/pages/${p.slug}`),
        lastModified: p.updatedAt,
        changeFrequency: "monthly",
        priority: 0.5,
      });
    }
  } catch (err) {
    console.error("[sitemap] page read failed:", (err as Error)?.message);
  }

  return entries;
}
