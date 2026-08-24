import type { NextRequest } from "next/server";
import { prisma } from "@/server/db/prisma";
import { requireAdmin } from "@/server/services/auth/adminAuth";
import { ensureUniqueSlug } from "@/server/utils/slug";
import { sanitizeOptional } from "@/server/utils/sanitize";
import { notFound } from "@/server/utils/httpError";
import { invalidateBrands } from "@/server/utils/cacheInvalidate";
import type { CreateBrandInput, UpdateBrandInput } from "@/server/validators/brand";

async function slugTaken(slug: string, excludeId?: string): Promise<boolean> {
  const found = await prisma.brand.findUnique({ where: { slug }, select: { id: true } });
  return !!found && found.id !== excludeId;
}

export async function list(req: NextRequest) {
  await requireAdmin(req);
  return prisma.brand.findMany({
    select: {
      id: true,
      slug: true,
      name: true,
      logoUrl: true,
      _count: { select: { products: true } },
    },
    orderBy: { name: "asc" },
  });
}

export async function create(req: NextRequest, input: CreateBrandInput) {
  await requireAdmin(req);
  const slug = await ensureUniqueSlug(input.slug || input.name, (s) => slugTaken(s));
  const brand = await prisma.brand.create({
    data: {
      slug,
      name: input.name,
      logoUrl: input.logoUrl ?? null,
      description: sanitizeOptional(input.description) ?? null,
      metaTitle: input.metaTitle ?? null,
      metaDescription: input.metaDescription ?? null,
    },
  });
  await invalidateBrands();
  return brand;
}

export async function update(req: NextRequest, id: string, input: UpdateBrandInput) {
  await requireAdmin(req);
  const existing = await prisma.brand.findUnique({
    where: { id },
    select: { id: true, slug: true },
  });
  if (!existing) throw notFound("Brand not found");

  let slug = existing.slug;
  if (input.slug && input.slug !== existing.slug) {
    slug = await ensureUniqueSlug(input.slug, (s) => slugTaken(s, id));
  }

  const brand = await prisma.brand.update({
    where: { id },
    data: {
      ...(slug !== existing.slug ? { slug } : {}),
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.logoUrl !== undefined ? { logoUrl: input.logoUrl ?? null } : {}),
      ...(input.description !== undefined
        ? { description: sanitizeOptional(input.description) ?? null }
        : {}),
      ...(input.metaTitle !== undefined ? { metaTitle: input.metaTitle ?? null } : {}),
      ...(input.metaDescription !== undefined
        ? { metaDescription: input.metaDescription ?? null }
        : {}),
    },
  });
  await invalidateBrands();
  return brand;
}

export async function remove(req: NextRequest, id: string): Promise<{ ok: true }> {
  await requireAdmin(req);
  const existing = await prisma.brand.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw notFound("Brand not found");
  await prisma.brand.delete({ where: { id } });
  await invalidateBrands();
  return { ok: true };
}
