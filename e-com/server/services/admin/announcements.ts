import type { NextRequest } from "next/server";
import { prisma } from "@/server/db/prisma";
import { requireAdmin } from "@/server/services/auth/adminAuth";
import { notFound } from "@/server/utils/httpError";
import type {
  CreateAnnouncementInput,
  UpdateAnnouncementInput,
} from "@/server/validators/admin";

export async function list(req: NextRequest) {
  await requireAdmin(req);
  return prisma.announcement.findMany({ orderBy: { position: "asc" } });
}

export async function create(req: NextRequest, input: CreateAnnouncementInput) {
  await requireAdmin(req);
  return prisma.announcement.create({
    data: { text: input.text, position: input.position, active: input.active },
  });
}

export async function update(req: NextRequest, id: string, input: UpdateAnnouncementInput) {
  await requireAdmin(req);
  const existing = await prisma.announcement.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw notFound("Announcement not found");
  return prisma.announcement.update({
    where: { id },
    data: {
      ...(input.text !== undefined ? { text: input.text } : {}),
      ...(input.position !== undefined ? { position: input.position } : {}),
      ...(input.active !== undefined ? { active: input.active } : {}),
    },
  });
}

export async function remove(req: NextRequest, id: string): Promise<{ ok: true }> {
  await requireAdmin(req);
  const existing = await prisma.announcement.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw notFound("Announcement not found");
  await prisma.announcement.delete({ where: { id } });
  return { ok: true };
}
