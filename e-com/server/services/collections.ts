import { prisma } from "@/server/db/prisma";
import { cached } from "@/server/utils/cache";
import { cacheKeys, CACHE_TTL } from "@/server/utils/cacheKeys";
import * as products from "./products";

export interface CollectionDTO {
  id: string;
  slug: string;
  title: string;
  type: string;
  imageUrl: string | null;
  description: string | null;
}

export interface GroupedCollections {
  category: CollectionDTO[];
  brand: CollectionDTO[];
  custom: CollectionDTO[];
}

async function queryAll(): Promise<GroupedCollections> {
  const rows = await prisma.collection.findMany({
    select: {
      id: true,
      slug: true,
      title: true,
      type: true,
      imageUrl: true,
      description: true,
    },
    orderBy: { title: "asc" },
  });

  const grouped: GroupedCollections = { category: [], brand: [], custom: [] };
  for (const c of rows) {
    if (c.type === "BRAND") grouped.brand.push(c);
    else if (c.type === "CATEGORY") grouped.category.push(c);
    else grouped.custom.push(c);
  }
  return grouped;
}

/** All collections grouped by type (for the mega-menu + index). Cached 300s. */
export function list(): Promise<GroupedCollections> {
  return cached(cacheKeys.collectionsAll(), CACHE_TTL.collections, queryAll);
}

/**
 * A collection by slug plus its paginated ACTIVE products (via products.list).
 * Returns null when the collection doesn't exist.
 */
export async function getBySlug(
  slug: string,
  query: { sort?: string; page?: string; pageSize?: string } = {}
) {
  const collection = await prisma.collection.findUnique({
    where: { slug },
    select: {
      id: true,
      slug: true,
      title: true,
      type: true,
      imageUrl: true,
      description: true,
      metaTitle: true,
      metaDescription: true,
    },
  });
  if (!collection) return null;

  const productPage = await products.list({
    collection: slug,
    sort: query.sort,
    page: query.page,
    pageSize: query.pageSize,
  });

  return { collection, products: productPage };
}
