import type { NextRequest } from "next/server";
import { prisma } from "@/server/db/prisma";
import { requireAdmin } from "@/server/services/auth/adminAuth";
import { ensureUniqueSlug } from "@/server/utils/slug";
import { sanitizeHtml } from "@/server/utils/sanitize";
import { notFound } from "@/server/utils/httpError";
import type { CreatePageInput, UpdatePageInput } from "@/server/validators/admin";

async function slugTaken(slug: string, excludeId?: string): Promise<boolean> {
  const found = await prisma.page.findUnique({ where: { slug }, select: { id: true } });
  return !!found && found.id !== excludeId;
}

export async function list(req: NextRequest) {
  await requireAdmin(req);
  return prisma.page.findMany({
    select: { id: true, slug: true, title: true, updatedAt: true },
    orderBy: { title: "asc" },
  });
}

export async function getById(req: NextRequest, id: string) {
  await requireAdmin(req);
  const page = await prisma.page.findUnique({ where: { id } });
  if (!page) throw notFound("Page not found");
  return page;
}

export async function create(req: NextRequest, input: CreatePageInput) {
  await requireAdmin(req);
  const slug = await ensureUniqueSlug(input.slug || input.title, (s) => slugTaken(s));
  return prisma.page.create({
    data: {
      slug,
      title: input.title,
      body: sanitizeHtml(input.body), // strip scripts/XSS before storing
      metaTitle: input.metaTitle ?? null,
      metaDescription: input.metaDescription ?? null,
    },
  });
}

export async function update(req: NextRequest, id: string, input: UpdatePageInput) {
  await requireAdmin(req);
  const existing = await prisma.page.findUnique({
    where: { id },
    select: { id: true, slug: true },
  });
  if (!existing) throw notFound("Page not found");

  let slug = existing.slug;
  if (input.slug && input.slug !== existing.slug) {
    slug = await ensureUniqueSlug(input.slug, (s) => slugTaken(s, id));
  }

  return prisma.page.update({
    where: { id },
    data: {
      ...(slug !== existing.slug ? { slug } : {}),
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.body !== undefined ? { body: sanitizeHtml(input.body) } : {}),
      ...(input.metaTitle !== undefined ? { metaTitle: input.metaTitle ?? null } : {}),
      ...(input.metaDescription !== undefined
        ? { metaDescription: input.metaDescription ?? null }
        : {}),
    },
  });
}

export async function remove(req: NextRequest, id: string): Promise<{ ok: true }> {
  await requireAdmin(req);
  const existing = await prisma.page.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw notFound("Page not found");
  await prisma.page.delete({ where: { id } });
  return { ok: true };
}
