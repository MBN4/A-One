import type { NextRequest } from "next/server";
import type { Prisma, ProductStatus } from "@prisma/client";
import { prisma } from "@/server/db/prisma";
import { requireAdmin } from "@/server/services/auth/adminAuth";
import { ensureUniqueSlug, slugify } from "@/server/utils/slug";
import { sanitizeOptional } from "@/server/utils/sanitize";
import { notFound } from "@/server/utils/httpError";
import { invalidateProducts, invalidateCollections } from "@/server/utils/cacheInvalidate";
import { parsePagination, paginate, type Paginated } from "@/server/utils/pagination";
import type { CreateProductInput, UpdateProductInput } from "@/server/validators/product";
import type { ReorderImagesInput } from "@/server/validators/admin";

async function productSlugTaken(slug: string, excludeId?: string): Promise<boolean> {
  const found = await prisma.product.findUnique({ where: { slug }, select: { id: true } });
  return !!found && found.id !== excludeId;
}

const detailInclude = {
  images: { orderBy: { position: "asc" as const } },
  variants: true,
  collections: { select: { collectionId: true } },
  brand: { select: { id: true, name: true, slug: true } },
} satisfies Prisma.ProductInclude;

/* --------------------------------------------------------------- admin list */

export interface AdminProductListParams {
  q?: string;
  status?: string;
  brand?: string; // brand slug
  collection?: string; // collection slug
  page?: string;
  pageSize?: string;
}

export interface AdminProductRow {
  id: string;
  slug: string;
  title: string;
  price: number;
  status: string;
  sku: string | null;
  brand: { name: string } | null;
  image: string | null;
  updatedAt: Date;
}

export async function list(
  req: NextRequest,
  params: AdminProductListParams
): Promise<Paginated<AdminProductRow>> {
  await requireAdmin(req);
  const { page, pageSize, skip, take } = parsePagination(params.page, params.pageSize);

  const where: Prisma.ProductWhereInput = {};
  if (params.status) where.status = params.status as ProductStatus;
  if (params.brand) where.brand = { slug: params.brand };
  if (params.collection) where.collections = { some: { collection: { slug: params.collection } } };
  if (params.q) {
    where.OR = [
      { title: { contains: params.q, mode: "insensitive" } },
      { sku: { contains: params.q, mode: "insensitive" } },
    ];
  }

  const [rows, total] = await Promise.all([
    prisma.product.findMany({
      where,
      select: {
        id: true,
        slug: true,
        title: true,
        price: true,
        status: true,
        sku: true,
        updatedAt: true,
        brand: { select: { name: true } },
        images: { select: { url: true }, orderBy: { position: "asc" }, take: 1 },
      },
      orderBy: { updatedAt: "desc" },
      skip,
      take,
    }),
    prisma.product.count({ where }),
  ]);

  const items: AdminProductRow[] = rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    title: r.title,
    price: r.price,
    status: r.status,
    sku: r.sku,
    brand: r.brand,
    image: r.images[0]?.url ?? null,
    updatedAt: r.updatedAt,
  }));
  return paginate(items, total, page, pageSize);
}

export async function getById(req: NextRequest, id: string) {
  await requireAdmin(req);
  const product = await prisma.product.findUnique({ where: { id }, include: detailInclude });
  if (!product) throw notFound("Product not found");
  return product;
}

/* ------------------------------------------------------------------ create */

export async function create(req: NextRequest, input: CreateProductInput) {
  await requireAdmin(req);

  const slug = await ensureUniqueSlug(input.slug || input.title, (s) => productSlugTaken(s));

  const product = await prisma.product.create({
    data: {
      slug,
      title: input.title,
      description: sanitizeOptional(input.description) ?? null,
      price: input.price,
      compareAtPrice: input.compareAtPrice ?? null,
      sku: input.sku ?? null,
      status: input.status,
      brandId: input.brandId ?? null,
      metaTitle: input.metaTitle ?? null,
      metaDescription: input.metaDescription ?? null,
      images: {
        create: input.images.map((img, i) => ({
          url: img.url,
          alt: img.alt ?? null,
          position: img.position ?? i,
        })),
      },
      collections: {
        create: input.collectionIds.map((collectionId) => ({ collectionId })),
      },
    },
    include: detailInclude,
  });

  await invalidateProducts(slug);
  if (input.collectionIds.length) await invalidateCollections();
  return product;
}

/* ------------------------------------------------------------------ update */

export async function update(req: NextRequest, id: string, input: UpdateProductInput) {
  await requireAdmin(req);

  const existing = await prisma.product.findUnique({
    where: { id },
    select: { id: true, slug: true },
  });
  if (!existing) throw notFound("Product not found");

  // Only regenerate the slug when one is explicitly supplied.
  let slug = existing.slug;
  if (input.slug && input.slug !== existing.slug) {
    slug = await ensureUniqueSlug(input.slug, (s) => productSlugTaken(s, id));
  }

  const data: Prisma.ProductUpdateInput = {};
  if (slug !== existing.slug) data.slug = slug;
  if (input.title !== undefined) data.title = input.title;
  if (input.description !== undefined) data.description = sanitizeOptional(input.description) ?? null;
  if (input.price !== undefined) data.price = input.price;
  if (input.compareAtPrice !== undefined) data.compareAtPrice = input.compareAtPrice ?? null;
  if (input.sku !== undefined) data.sku = input.sku ?? null;
  if (input.status !== undefined) data.status = input.status;
  if (input.metaTitle !== undefined) data.metaTitle = input.metaTitle ?? null;
  if (input.metaDescription !== undefined) data.metaDescription = input.metaDescription ?? null;
  if (input.brandId !== undefined) {
    data.brand = input.brandId ? { connect: { id: input.brandId } } : { disconnect: true };
  }

  const collectionsChanged = input.collectionIds !== undefined;

  const product = await prisma.$transaction(async (tx) => {
    await tx.product.update({ where: { id }, data });

    if (input.images !== undefined) {
      await tx.productImage.deleteMany({ where: { productId: id } });
      if (input.images.length) {
        await tx.productImage.createMany({
          data: input.images.map((img, i) => ({
            productId: id,
            url: img.url,
            alt: img.alt ?? null,
            position: img.position ?? i,
          })),
        });
      }
    }

    if (collectionsChanged) {
      await tx.productCollection.deleteMany({ where: { productId: id } });
      if (input.collectionIds!.length) {
        await tx.productCollection.createMany({
          data: input.collectionIds!.map((collectionId) => ({ productId: id, collectionId })),
        });
      }
    }

    return tx.product.findUnique({ where: { id }, include: detailInclude });
  });

  await invalidateProducts(existing.slug);
  if (slug !== existing.slug) await invalidateProducts(slug);
  if (collectionsChanged) await invalidateCollections();
  return product;
}

/* ------------------------------------------------------------------ remove */

export async function remove(req: NextRequest, id: string): Promise<{ ok: true }> {
  await requireAdmin(req);
  const existing = await prisma.product.findUnique({ where: { id }, select: { slug: true } });
  if (!existing) throw notFound("Product not found");

  await prisma.product.delete({ where: { id } }); // cascades images/variants/joins
  await invalidateProducts(existing.slug);
  await invalidateCollections();
  return { ok: true };
}

/* ----------------------------------------------------------- reorderImages */

export async function reorderImages(
  req: NextRequest,
  id: string,
  input: ReorderImagesInput
): Promise<{ ok: true }> {
  await requireAdmin(req);
  const product = await prisma.product.findUnique({
    where: { id },
    select: { slug: true, images: { select: { id: true } } },
  });
  if (!product) throw notFound("Product not found");

  const ownIds = new Set(product.images.map((i) => i.id));
  const ordered = input.imageIds.filter((imgId) => ownIds.has(imgId));

  await prisma.$transaction(
    ordered.map((imgId, position) =>
      prisma.productImage.update({ where: { id: imgId }, data: { position } })
    )
  );

  await invalidateProducts(product.slug);
  return { ok: true };
}
