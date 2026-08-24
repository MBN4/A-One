import { prisma } from "@/server/db/prisma";
import { cached } from "@/server/utils/cache";

export interface PublicBanner {
  id: string;
  imageUrl: string;
  linkUrl: string | null;
  alt: string | null;
  position: number;
}

const CACHE_KEY = "banners:active";
const CACHE_TTL = 300; // 5 min

async function queryActive(): Promise<PublicBanner[]> {
  return prisma.banner.findMany({
    where: { active: true },
    select: { id: true, imageUrl: true, linkUrl: true, alt: true, position: true },
    orderBy: { position: "asc" },
  });
}

/** Active homepage banners, ordered by position. Cached 300s. */
export function listActive(): Promise<PublicBanner[]> {
  return cached(CACHE_KEY, CACHE_TTL, queryActive);
}
