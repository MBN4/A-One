import type { NextRequest } from "next/server";
import { prisma } from "@/server/db/prisma";
import { requireAdmin } from "@/server/services/auth/adminAuth";
import { ensureUniqueSlug } from "@/server/utils/slug";
import { sanitizeOptional } from "@/server/utils/sanitize";
import { notFound } from "@/server/utils/httpError";
import { invalidateCollections } from "@/server/utils/cacheInvalidate";
import type {
  CreateCollectionInput,
  UpdateCollectionInput,
} from "@/server/validators/collection";
import type { AssignProductsInput } from "@/server/validators/admin";

async function slugTaken(slug: string, excludeId?: string): Promise<boolean> {
  const found = await prisma.collection.findUnique({ where: { slug }, select: { id: true } });
  return !!found && found.id !== excludeId;
}

export async function list(req: NextRequest) {
  await requireAdmin(req);
  return prisma.collection.findMany({
    select: {
      id: true,
      slug: true,
      title: true,
      type: true,
      imageUrl: true,
      _count: { select: { products: true } },
    },
    orderBy: [{ type: "asc" }, { title: "asc" }],
  });
}

export async function getById(req: NextRequest, id: string) {
  await requireAdmin(req);
  const collection = await prisma.collection.findUnique({
    where: { id },
    include: { _count: { select: { products: true } } },
  });
  if (!collection) throw notFound("Collection not found");
  return collection;
}

export async function create(req: NextRequest, input: CreateCollectionInput) {
  await requireAdmin(req);
  const slug = await ensureUniqueSlug(input.slug || input.title, (s) => slugTaken(s));
  const collection = await prisma.collection.create({
    data: {
      slug,
      title: input.title,
      type: input.type,
      imageUrl: input.imageUrl ?? null,
      description: sanitizeOptional(input.description) ?? null,
      metaTitle: input.metaTitle ?? null,
      metaDescription: input.metaDescription ?? null,
    },
  });
  await invalidateCollections();
  return collection;
}

export async function update(req: NextRequest, id: string, input: UpdateCollectionInput) {
  await requireAdmin(req);
  const existing = await prisma.collection.findUnique({
    where: { id },
    select: { id: true, slug: true },
  });
  if (!existing) throw notFound("Collection not found");

  let slug = existing.slug;
  if (input.slug && input.slug !== existing.slug) {
    slug = await ensureUniqueSlug(input.slug, (s) => slugTaken(s, id));
  }

  const collection = await prisma.collection.update({
    where: { id },
    data: {
      ...(slug !== existing.slug ? { slug } : {}),
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.type !== undefined ? { type: input.type } : {}),
      ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl ?? null } : {}),
      ...(input.description !== undefined
        ? { description: sanitizeOptional(input.description) ?? null }
        : {}),
      ...(input.metaTitle !== undefined ? { metaTitle: input.metaTitle ?? null } : {}),
      ...(input.metaDescription !== undefined
        ? { metaDescription: input.metaDescription ?? null }
        : {}),
    },
  });
  await invalidateCollections();
  return collection;
}

export async function remove(req: NextRequest, id: string): Promise<{ ok: true }> {
  await requireAdmin(req);
  const existing = await prisma.collection.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw notFound("Collection not found");
  await prisma.collection.delete({ where: { id } }); // cascades ProductCollection
  await invalidateCollections();
  return { ok: true };
}

/**
 * Assign products to a collection. `mode`:
 *  - `set`    → membership becomes exactly `productIds`
 *  - `add`    → add the given products (idempotent)
 *  - `remove` → detach the given products
 */
export async function assignProducts(
  req: NextRequest,
  id: string,
  input: AssignProductsInput
): Promise<{ ok: true; count: number }> {
  await requireAdmin(req);
  const collection = await prisma.collection.findUnique({ where: { id }, select: { id: true } });
  if (!collection) throw notFound("Collection not found");

  await prisma.$transaction(async (tx) => {
    if (input.mode === "set") {
      await tx.productCollection.deleteMany({ where: { collectionId: id } });
      if (input.productIds.length) {
        await tx.productCollection.createMany({
          data: input.productIds.map((productId) => ({ productId, collectionId: id })),
          skipDuplicates: true,
        });
      }
    } else if (input.mode === "add") {
      await tx.productCollection.createMany({
        data: input.productIds.map((productId) => ({ productId, collectionId: id })),
        skipDuplicates: true,
      });
    } else {
      await tx.productCollection.deleteMany({
        where: { collectionId: id, productId: { in: input.productIds } },
      });
    }
  });

  const count = await prisma.productCollection.count({ where: { collectionId: id } });
  await invalidateCollections();
  return { ok: true, count };
}
