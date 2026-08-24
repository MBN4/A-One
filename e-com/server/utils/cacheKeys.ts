import { createHash } from "crypto";

/** Namespaced Redis cache keys + TTLs, shared by readers and invalidators. */

export const CACHE_TTL = {
  collections: 300,
  brands: 300,
  productsList: 60,
  productDetail: 120,
  page: 300,
} as const;

/** Stable short hash of a normalized query object. */
function hashQuery(query: Record<string, string | undefined>): string {
  const normalized = Object.keys(query)
    .filter((k) => query[k] !== undefined && query[k] !== "")
    .sort()
    .map((k) => `${k}=${query[k]}`)
    .join("&");
  return createHash("sha1").update(normalized).digest("hex").slice(0, 16);
}

export const cacheKeys = {
  collectionsAll: () => "collections:all",
  brandsAll: () => "brands:all",
  productsList: (query: Record<string, string | undefined>) =>
    `products:list:${hashQuery(query)}`,
  productDetail: (slug: string) => `product:${slug}`,
  pageDetail: (slug: string) => `page:${slug}`,
  // Glob patterns used for invalidation.
  productsListPattern: () => "products:list:*",
  productDetailPattern: () => "product:*",
  pageDetailPattern: () => "page:*",
};
