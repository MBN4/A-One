import { prisma } from "@/server/db/prisma";
import { cached } from "@/server/utils/cache";

export interface PublicAnnouncement {
  id: string;
  text: string;
  position: number;
}

const CACHE_KEY = "announcements:active";
const CACHE_TTL = 300; // 5 min — matches collections/brands cadence

async function queryActive(): Promise<PublicAnnouncement[]> {
  return prisma.announcement.findMany({
    where: { active: true },
    select: { id: true, text: true, position: true },
    orderBy: { position: "asc" },
  });
}

/** Active announcements for the storefront bar, ordered by position. Cached 300s. */
export function listActive(): Promise<PublicAnnouncement[]> {
  return cached(CACHE_KEY, CACHE_TTL, queryActive);
}
