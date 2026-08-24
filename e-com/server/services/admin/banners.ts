import type { NextRequest } from "next/server";
import { prisma } from "@/server/db/prisma";
import { requireAdmin } from "@/server/services/auth/adminAuth";
import { notFound } from "@/server/utils/httpError";
import type { CreateBannerInput, UpdateBannerInput } from "@/server/validators/admin";

export async function list(req: NextRequest) {
  await requireAdmin(req);
  return prisma.banner.findMany({ orderBy: { position: "asc" } });
}

export async function create(req: NextRequest, input: CreateBannerInput) {
  await requireAdmin(req);
  return prisma.banner.create({
    data: {
      imageUrl: input.imageUrl,
      linkUrl: input.linkUrl ?? null,
      alt: input.alt ?? null,
      position: input.position,
      active: input.active,
    },
  });
}

export async function update(req: NextRequest, id: string, input: UpdateBannerInput) {
  await requireAdmin(req);
  const existing = await prisma.banner.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw notFound("Banner not found");
  return prisma.banner.update({
    where: { id },
    data: {
      ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl } : {}),
      ...(input.linkUrl !== undefined ? { linkUrl: input.linkUrl ?? null } : {}),
      ...(input.alt !== undefined ? { alt: input.alt ?? null } : {}),
      ...(input.position !== undefined ? { position: input.position } : {}),
      ...(input.active !== undefined ? { active: input.active } : {}),
    },
  });
}

export async function remove(req: NextRequest, id: string): Promise<{ ok: true }> {
  await requireAdmin(req);
  const existing = await prisma.banner.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw notFound("Banner not found");
  await prisma.banner.delete({ where: { id } });
  return { ok: true };
}
