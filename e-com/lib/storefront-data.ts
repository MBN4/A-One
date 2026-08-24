/**
 * SERVER-ONLY storefront data layer.
 *
 * Step 8 rendering strategy: the Home / Collection / Product pages are Server
 * Components rendered with ISR. Per the Step 8 brief, Server Components may
 * call the same `server/services` READ functions directly on the server (this
 * is server-side, never shipped to the browser). We use direct service reads —
 * NOT self-`fetch('/api/..')` — because they:
 *   1. work during `next build` / ISR regeneration without a running HTTP server,
 *   2. reuse the exact same Redis-cached read paths the public API uses, and
 *   3. avoid an extra network hop.
 *
 * The strict "no /server import in the frontend" rule still holds for CLIENT
 * components + the browser bundle — this file is only imported by Server
 * Components. Every read is wrapped so a transient infra outage (DB/Redis)
 * degrades gracefully (empty section / notFound) instead of crashing the page
 * or breaking the build.
 *
 * Do NOT import this module from a "use client" file.
 */

import * as products from "@/server/services/products";
import * as collections from "@/server/services/collections";
import * as brands from "@/server/services/brands";
import * as banners from "@/server/services/banners";
import * as pages from "@/server/services/pages";
import { sanitizeHtml } from "@/server/utils/sanitize";

import type { ProductCardDTO, ProductDetailDTO } from "@/server/services/products";
import type { GroupedCollections } from "@/server/services/collections";
import type { PublicBanner } from "@/server/services/banners";
import type { BrandDTO } from "@/server/services/brands";
import type { PageDTO } from "@/server/services/pages";

async function safe<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    console.error("[storefront-data] read failed:", (err as Error)?.message);
    return fallback;
  }
}

export async function getActiveBanners(): Promise<PublicBanner[]> {
  return safe(() => banners.listActive(), []);
}

export async function getGroupedCollections(): Promise<GroupedCollections> {
  return safe(() => collections.list(), { category: [], brand: [], custom: [] });
}

export async function getBrands(): Promise<BrandDTO[]> {
  return safe(() => brands.list(), []);
}

/** Newest ACTIVE products (used by Popular / New / Trending home sections). */
export async function getNewestProducts(limit = 8, page = 1): Promise<ProductCardDTO[]> {
  const res = await safe(
    () => products.list({ sort: "newest", page: String(page), pageSize: String(limit) }),
    null
  );
  return res?.items ?? [];
}

/** Slugs of recent ACTIVE products, for `generateStaticParams`. Capped at the
 *  API page-size max (60); the long tail is ISR-generated on first request. */
export async function getProductSlugs(limit = 60): Promise<string[]> {
  const res = await safe(
    () => products.list({ sort: "newest", pageSize: String(limit) }),
    null
  );
  return (res?.items ?? []).map((p) => p.slug);
}

/** Products of a specific collection (used for a "Trending" custom collection). */
export async function getCollectionProducts(
  slug: string,
  limit = 8
): Promise<ProductCardDTO[]> {
  const res = await safe(
    () => products.list({ collection: slug, sort: "newest", pageSize: String(limit) }),
    null
  );
  return res?.items ?? [];
}

export interface CollectionPage {
  collection: {
    id: string;
    slug: string;
    title: string;
    type: string;
    imageUrl: string | null;
    description: string | null;
    metaTitle: string | null;
    metaDescription: string | null;
  };
  products: {
    items: ProductCardDTO[];
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

/** Collection meta + one page of products. Returns null when the slug is
 *  unknown OR on infra error (page handler maps null → notFound()). */
export async function getCollection(
  slug: string,
  query: { sort?: string; page?: string; brand?: string } = {}
): Promise<CollectionPage | null> {
  return safe(async () => {
    // collections.getBySlug returns the collection + products filtered to it.
    const data = await collections.getBySlug(slug, {
      sort: query.sort,
      page: query.page,
    });
    if (!data) return null;
    // Optional brand narrowing within a category page (SSR-friendly filter).
    if (query.brand) {
      const filtered = await products.list({
        collection: slug,
        brand: query.brand,
        sort: query.sort,
        page: query.page,
      });
      return { collection: data.collection, products: filtered };
    }
    return data as CollectionPage;
  }, null);
}

/** Full product detail, with the description re-sanitized on the server before
 *  it ever reaches the client. Returns null when not found / on error. */
export async function getProduct(slug: string): Promise<ProductDetailDTO | null> {
  return safe(async () => {
    const product = await products.getBySlug(slug);
    if (!product) return null;
    return {
      ...product,
      description: product.description ? sanitizeHtml(product.description) : null,
    };
  }, null);
}

/** All known CMS page slugs, for `generateStaticParams`. */
export async function getPageSlugs(): Promise<string[]> {
  return safe(() => pages.listSlugs(), []);
}

/** A CMS page by slug, with the description re-sanitized before it reaches the
 *  client. Returns null when unknown / on error (page handler maps -> notFound()). */
export async function getPage(slug: string): Promise<PageDTO | null> {
  return safe(async () => {
    const page = await pages.getBySlug(slug);
    if (!page) return null;
    return { ...page, body: sanitizeHtml(page.body) };
  }, null);
}

export type { ProductCardDTO, ProductDetailDTO, PageDTO };
