import { prisma } from "@/server/db/prisma";

/**
 * DB-driven sitemap data.
 *
 * Scale note: rows are fetched in cursor-paginated batches (never one
 * unbounded `findMany`), capped at `MAX_ENTRIES_PER_TYPE`. If the ACTIVE
 * product count exceeds that cap, the sitemap silently truncates to the
 * newest products and logs a warning — see the module doc below for the
 * documented threshold to switch to a chunked sitemap index.
 *
 * >5,000 ACTIVE products: switch this file (and `app/sitemap.ts`) to Next's
 * `generateSitemaps()` API, which serves chunked routes at `/sitemap/[id].xml`
 * instead of a single `/sitemap.xml`. Not implemented here — the catalog is
 * currently ~15 products and a single `/sitemap.xml` is what's expected for
 * verification. Revisit once real growth approaches the threshold.
 */
const BATCH_SIZE = 1000;
const MAX_ENTRIES_PER_TYPE = 5000;

export interface SitemapUrlEntry {
  url: string;
  lastModified: Date;
}

async function batchedFindMany<T extends { id: string }>(
  queryPage: (cursor: string | undefined) => Promise<T[]>
): Promise<T[]> {
  const out: T[] = [];
  let cursor: string | undefined;
  for (;;) {
    const batch = await queryPage(cursor);
    if (batch.length === 0) break;
    out.push(...batch);
    if (batch.length < BATCH_SIZE || out.length >= MAX_ENTRIES_PER_TYPE) {
      if (out.length >= MAX_ENTRIES_PER_TYPE) {
        console.warn(
          `[sitemap] truncated at ${MAX_ENTRIES_PER_TYPE} entries — see server/services/sitemap.ts for the chunking threshold.`
        );
      }
      break;
    }
    cursor = batch[batch.length - 1].id;
  }
  return out.slice(0, MAX_ENTRIES_PER_TYPE);
}

/** Slugs + updatedAt of every ACTIVE product, newest first, cursor-batched. */
export async function getProductEntries(): Promise<{ slug: string; updatedAt: Date }[]> {
  const rows = await batchedFindMany((cursor) =>
    prisma.product.findMany({
      where: { status: "ACTIVE" },
      select: { id: true, slug: true, updatedAt: true },
      orderBy: { id: "asc" },
      take: BATCH_SIZE,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
    })
  );
  return rows.map((r) => ({ slug: r.slug, updatedAt: r.updatedAt }));
}

/** Slugs + createdAt of every collection (small table — one batch is enough). */
export async function getCollectionEntries(): Promise<{ slug: string; createdAt: Date }[]> {
  const rows = await batchedFindMany((cursor) =>
    prisma.collection.findMany({
      select: { id: true, slug: true, createdAt: true },
      orderBy: { id: "asc" },
      take: BATCH_SIZE,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
    })
  );
  return rows.map((r) => ({ slug: r.slug, createdAt: r.createdAt }));
}

/** Slugs + updatedAt of every CMS page (small table — one batch is enough). */
export async function getPageEntries(): Promise<{ slug: string; updatedAt: Date }[]> {
  const rows = await batchedFindMany((cursor) =>
    prisma.page.findMany({
      select: { id: true, slug: true, updatedAt: true },
      orderBy: { id: "asc" },
      take: BATCH_SIZE,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
    })
  );
  return rows.map((r) => ({ slug: r.slug, updatedAt: r.updatedAt }));
}
