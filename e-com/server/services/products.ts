import type { Prisma } from "@prisma/client";
import { prisma } from "@/server/db/prisma";
import { cached } from "@/server/utils/cache";
import { cacheKeys, CACHE_TTL } from "@/server/utils/cacheKeys";
import {
  parsePagination,
  paginate,
  type Paginated,
} from "@/server/utils/pagination";

export type ProductSort = "newest" | "price_asc" | "price_desc";

export interface ProductListParams {
  collection?: string; // collection slug
  brand?: string; // brand slug
  q?: string; // title search
  sort?: string;
  page?: string;
  pageSize?: string;
}

/** Lightweight product card DTO for lists. */
export interface ProductCardDTO {
  id: string;
  slug: string;
  title: string;
  price: number;
  compareAtPrice: number | null;
  status: string;
  brand: { slug: string; name: string } | null;
  image: { url: string; alt: string | null } | null;
  /** Second image, when present, for the storefront card hover-swap. */
  hoverImage: { url: string; alt: string | null } | null;
}

const cardSelect = {
  id: true,
  slug: true,
  title: true,
  price: true,
  compareAtPrice: true,
  status: true,
  brand: { select: { slug: true, name: true } },
  images: {
    select: { url: true, alt: true },
    orderBy: { position: "asc" as const },
    take: 2, // primary + hover-swap image
  },
} satisfies Prisma.ProductSelect;

type ProductCardRow = Prisma.ProductGetPayload<{ select: typeof cardSelect }>;

/** Card-shaped Prisma select, reused by other services (e.g. search). */
export const productCardSelect = cardSelect;

/** Map a card-shaped Prisma row to the public product card DTO. */
export function toProductCard(p: ProductCardRow): ProductCardDTO {
  return toCard(p);
}

function toCard(p: ProductCardRow): ProductCardDTO {
  return {
    id: p.id,
    slug: p.slug,
    title: p.title,
    price: p.price,
    compareAtPrice: p.compareAtPrice,
    status: p.status,
    brand: p.brand ?? null,
    image: p.images[0] ?? null,
    hoverImage: p.images[1] ?? null,
  };
}

function orderByFor(sort?: string): Prisma.ProductOrderByWithRelationInput {
  switch (sort) {
    case "price_asc":
      return { price: "asc" };
    case "price_desc":
      return { price: "desc" };
    case "newest":
    default:
      return { createdAt: "desc" };
  }
}

function buildWhere(params: ProductListParams): Prisma.ProductWhereInput {
  // Only ACTIVE products are ever public in lists.
  const where: Prisma.ProductWhereInput = { status: "ACTIVE" };
  if (params.brand) where.brand = { slug: params.brand };
  if (params.collection) {
    where.collections = { some: { collection: { slug: params.collection } } };
  }
  if (params.q) {
    where.title = { contains: params.q, mode: "insensitive" };
  }
  return where;
}

async function queryList(params: ProductListParams): Promise<Paginated<ProductCardDTO>> {
  const { page, pageSize, skip, take } = parsePagination(params.page, params.pageSize);
  const where = buildWhere(params);

  const [rows, total] = await Promise.all([
    prisma.product.findMany({
      where,
      select: cardSelect,
      orderBy: orderByFor(params.sort),
      skip,
      take,
    }),
    prisma.product.count({ where }),
  ]);

  return paginate(rows.map(toCard), total, page, pageSize);
}

/**
 * Paginated list of ACTIVE products. Cached per unique query string (60s).
 * `skipCache` lets internal callers (e.g. collection detail) opt out if needed.
 */
export function list(
  params: ProductListParams,
  opts: { skipCache?: boolean } = {}
): Promise<Paginated<ProductCardDTO>> {
  if (opts.skipCache) return queryList(params);
  const key = cacheKeys.productsList({
    collection: params.collection,
    brand: params.brand,
    q: params.q,
    sort: params.sort,
    page: params.page,
    pageSize: params.pageSize,
  });
  return cached(key, CACHE_TTL.productsList, () => queryList(params));
}

/** Full product detail DTO. */
export interface ProductDetailDTO {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  price: number;
  compareAtPrice: number | null;
  sku: string | null;
  status: string;
  metaTitle: string | null;
  metaDescription: string | null;
  brand: { slug: string; name: string; logoUrl: string | null } | null;
  images: { url: string; alt: string | null; position: number }[];
  variants: { id: string; title: string; price: number; sku: string | null; stock: number }[];
  collections: { slug: string; title: string }[];
  related: ProductCardDTO[];
}

async function queryBySlug(slug: string): Promise<ProductDetailDTO | null> {
  const product = await prisma.product.findFirst({
    where: { slug, status: { not: "DRAFT" } }, // DRAFT is never public
    select: {
      id: true,
      slug: true,
      title: true,
      description: true,
      price: true,
      compareAtPrice: true,
      sku: true,
      status: true,
      metaTitle: true,
      metaDescription: true,
      brand: { select: { slug: true, name: true, logoUrl: true } },
      images: {
        select: { url: true, alt: true, position: true },
        orderBy: { position: "asc" },
      },
      variants: {
        select: { id: true, title: true, price: true, sku: true, stock: true },
      },
      collections: { select: { collection: { select: { slug: true, title: true } } } },
    },
  });

  if (!product) return null;

  const collectionSlugs = product.collections.map((c) => c.collection.slug);

  // Related: other ACTIVE products sharing any of this product's collections.
  const relatedRows = collectionSlugs.length
    ? await prisma.product.findMany({
        where: {
          status: "ACTIVE",
          id: { not: product.id },
          collections: { some: { collection: { slug: { in: collectionSlugs } } } },
        },
        select: cardSelect,
        orderBy: { createdAt: "desc" },
        take: 8,
      })
    : [];

  return {
    id: product.id,
    slug: product.slug,
    title: product.title,
    description: product.description,
    price: product.price,
    compareAtPrice: product.compareAtPrice,
    sku: product.sku,
    status: product.status,
    metaTitle: product.metaTitle,
    metaDescription: product.metaDescription,
    brand: product.brand ?? null,
    images: product.images,
    variants: product.variants,
    collections: product.collections.map((c) => c.collection),
    related: relatedRows.map(toCard),
  };
}

/** Product detail by slug, including images (ordered), variants, brand,
 *  related products. Cached 120s. Returns null when not found. */
export function getBySlug(slug: string): Promise<ProductDetailDTO | null> {
  return cached(cacheKeys.productDetail(slug), CACHE_TTL.productDetail, () =>
    queryBySlug(slug)
  );
}
