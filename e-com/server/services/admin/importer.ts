import type { NextRequest } from "next/server";
import type { Prisma } from "@prisma/client";
import Papa from "papaparse";
import { prisma } from "@/server/db/prisma";
import { requireAdmin } from "@/server/services/auth/adminAuth";
import { rateLimit } from "@/server/utils/rateLimit";
import { HttpError, tooManyRequests } from "@/server/utils/httpError";
import { slugify } from "@/server/utils/slug";
import { sanitizeHtml } from "@/server/utils/sanitize";
import { invalidateAll } from "@/server/utils/cacheInvalidate";
import { importRowSchema, type ImportRow } from "@/server/validators/admin";

export const MAX_CSV_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_CSV_ROWS = 5000;
const BATCH_SIZE = 100;

export const IMPORT_COLUMNS = [
  "title",
  "slug",
  "brand",
  "price",
  "compareAtPrice",
  "sku",
  "status",
  "category",
  "imageUrls",
  "description",
  "metaTitle",
  "metaDescription",
] as const;

export interface ImportReport {
  imported: number;
  updated: number;
  failed: { row: number; reason: string }[];
  totalRows: number;
}

/** Rupees (as a string) → integer paisa. */
function toPaisa(value: string): number {
  return Math.round(Number(value) * 100);
}

/** Type-safe within-run caches so repeated brand/category names hit the DB once. */
type Tx = Prisma.TransactionClient;

async function resolveBrandId(
  tx: Tx,
  cache: Map<string, string>,
  name: string
): Promise<string | null> {
  const trimmed = name.trim();
  if (!trimmed) return null;
  const slug = slugify(trimmed);
  if (cache.has(slug)) return cache.get(slug)!;
  const brand = await tx.brand.upsert({
    where: { slug },
    create: { slug, name: trimmed },
    update: {},
    select: { id: true },
  });
  cache.set(slug, brand.id);
  return brand.id;
}

async function resolveCollectionId(
  tx: Tx,
  cache: Map<string, string>,
  title: string,
  type: "CATEGORY" | "BRAND" | "CUSTOM",
  slugOverride?: string
): Promise<string | null> {
  const trimmed = title.trim();
  if (!trimmed) return null;
  const slug = slugOverride ?? slugify(trimmed);
  if (cache.has(slug)) return cache.get(slug)!;
  const collection = await tx.collection.upsert({
    where: { slug },
    create: { slug, title: trimmed, type },
    update: {},
    select: { id: true },
  });
  cache.set(slug, collection.id);
  return collection.id;
}

async function importOneRow(
  tx: Tx,
  row: ImportRow,
  brandCache: Map<string, string>,
  collectionCache: Map<string, string>
): Promise<"imported" | "updated"> {
  const slug = slugify(row.slug || row.title);

  const brandId = await resolveBrandId(tx, brandCache, row.brand);

  // Collections to link: brand collection + category collection + optional K-Beauty.
  const collectionIds: string[] = [];
  if (row.brand.trim()) {
    const brandColId = await resolveCollectionId(
      tx,
      collectionCache,
      `${row.brand.trim()} Collection`,
      "BRAND",
      `brand-${slugify(row.brand)}`
    );
    if (brandColId) collectionIds.push(brandColId);
  }
  if (row.category.trim()) {
    const catId = await resolveCollectionId(tx, collectionCache, row.category, "CATEGORY");
    if (catId) collectionIds.push(catId);
    // Optional K-Beauty custom collection when the category signals Korean beauty.
    if (/k[-\s]?beauty|korean/i.test(row.category)) {
      const kb = await resolveCollectionId(tx, collectionCache, "K-Beauty", "CUSTOM", "k-beauty");
      if (kb) collectionIds.push(kb);
    }
  }

  const existing = await tx.product.findUnique({ where: { slug }, select: { id: true } });
  const outcome: "imported" | "updated" = existing ? "updated" : "imported";

  const data = {
    title: row.title,
    description: row.description ? sanitizeHtml(row.description) : null,
    price: toPaisa(row.price),
    compareAtPrice: row.compareAtPrice ? toPaisa(row.compareAtPrice) : null,
    sku: row.sku || null,
    status: (row.status ? row.status.toUpperCase() : "ACTIVE") as Prisma.ProductCreateInput["status"],
    metaTitle: row.metaTitle || null,
    metaDescription: row.metaDescription || null,
    brandId,
  };

  const product = await tx.product.upsert({
    where: { slug },
    create: { slug, ...data },
    update: data,
    select: { id: true },
  });

  // Replace images from the pipe-separated list.
  const urls = row.imageUrls
    .split("|")
    .map((u) => u.trim())
    .filter(Boolean);
  await tx.productImage.deleteMany({ where: { productId: product.id } });
  if (urls.length) {
    await tx.productImage.createMany({
      data: urls.map((url, i) => ({ productId: product.id, url, position: i })),
    });
  }

  // Link collections (idempotent).
  if (collectionIds.length) {
    await tx.productCollection.createMany({
      data: collectionIds.map((collectionId) => ({ productId: product.id, collectionId })),
      skipDuplicates: true,
    });
  }

  return outcome;
}

/**
 * Import products from CSV text. Validates each row independently; a bad row is
 * recorded in `failed` and NEVER aborts the whole import. Good rows are
 * processed in transactional batches to bound memory + keep writes atomic
 * per batch. Busts product/collection/brand caches at the end.
 */
export async function importProductsCsv(
  req: NextRequest,
  csvText: string
): Promise<ImportReport> {
  const admin = await requireAdmin(req);

  // Per-admin rate limit (20/min) to prevent accidental hammering.
  const rl = await rateLimit(`admin-import:${admin.id}`, 20, 60);
  if (!rl.allowed) throw tooManyRequests("Import rate limit exceeded, try again shortly");

  const parsed = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });

  const rows = parsed.data;
  if (rows.length > MAX_CSV_ROWS) {
    throw new HttpError(422, `CSV exceeds the ${MAX_CSV_ROWS}-row limit (${rows.length} rows)`);
  }

  const failed: { row: number; reason: string }[] = [];
  const goodRows: ImportRow[] = [];

  rows.forEach((raw, i) => {
    const rowNum = i + 2; // +1 for 0-index, +1 for the header line
    const result = importRowSchema.safeParse(raw);
    if (!result.success) {
      const reason = result.error.issues
        .map((issue) => `${issue.path.join(".") || "row"}: ${issue.message}`)
        .join("; ");
      failed.push({ row: rowNum, reason });
      return;
    }
    goodRows.push(result.data);
  });

  let imported = 0;
  let updated = 0;
  const brandCache = new Map<string, string>();
  const collectionCache = new Map<string, string>();

  const tally = (outcome: "imported" | "updated") => {
    if (outcome === "imported") imported++;
    else updated++;
  };

  for (let start = 0; start < goodRows.length; start += BATCH_SIZE) {
    const batch = goodRows.slice(start, start + BATCH_SIZE);
    try {
      // Fast path: the whole batch in one transaction.
      const outcomes = await prisma.$transaction(
        async (tx) => {
          const results: ("imported" | "updated")[] = [];
          for (const row of batch) {
            results.push(await importOneRow(tx, row, brandCache, collectionCache));
          }
          return results;
        },
        { timeout: 20_000 }
      );
      outcomes.forEach(tally);
    } catch {
      // A row in this batch aborted the transaction (Postgres aborts the whole
      // tx on the first error). Retry row-by-row in isolated transactions so
      // one bad row can't take down the rest. Cached ids from the rolled-back
      // batch may be stale, so clear the caches first.
      brandCache.clear();
      collectionCache.clear();
      for (let j = 0; j < batch.length; j++) {
        try {
          const outcome = await prisma.$transaction((tx) =>
            importOneRow(tx, batch[j], brandCache, collectionCache)
          );
          tally(outcome);
        } catch (err) {
          failed.push({
            row: start + j + 2,
            reason: err instanceof Error ? err.message : "Unknown error",
          });
        }
      }
    }
  }

  await invalidateAll();

  return { imported, updated, failed, totalRows: rows.length };
}

/** A sample CSV (headers + one example row) for the download template. */
export function importTemplateCsv(): string {
  const example = {
    title: "CeraVe Hydrating Cleanser 236ml",
    slug: "cerave-hydrating-cleanser-236ml",
    brand: "CeraVe",
    price: "2499.00",
    compareAtPrice: "2999.00",
    sku: "CV-HC-236",
    status: "ACTIVE",
    category: "Cleanser",
    imageUrls: "https://example.com/img1.jpg|https://example.com/img2.jpg",
    description: "Gentle hydrating cleanser for normal to dry skin.",
    metaTitle: "CeraVe Hydrating Cleanser",
    metaDescription: "Buy CeraVe Hydrating Cleanser in Pakistan.",
  };
  return Papa.unparse({ fields: [...IMPORT_COLUMNS], data: [example] });
}
