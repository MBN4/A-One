import { cacheDel } from "./cache";
import { cacheKeys } from "./cacheKeys";

/**
 * Cache-busting helpers. Exported for the admin write endpoints (Step 5) to
 * call after mutating data. Not wired to any write path here.
 */

/** Bust all product list caches + a single product detail (or all details). */
export async function invalidateProducts(slug?: string): Promise<void> {
  await cacheDel(cacheKeys.productsListPattern());
  await cacheDel(slug ? cacheKeys.productDetail(slug) : cacheKeys.productDetailPattern());
}

/** Bust the collections list cache (and product lists, which filter by collection). */
export async function invalidateCollections(): Promise<void> {
  await cacheDel(cacheKeys.collectionsAll());
  await cacheDel(cacheKeys.productsListPattern());
}

/** Bust the brands list cache (and product lists, which filter by brand). */
export async function invalidateBrands(): Promise<void> {
  await cacheDel(cacheKeys.brandsAll());
  await cacheDel(cacheKeys.productsListPattern());
}

/** Nuke every public read cache — use sparingly (e.g. bulk import). */
export async function invalidateAll(): Promise<void> {
  await Promise.all([invalidateProducts(), invalidateCollections(), invalidateBrands()]);
}
