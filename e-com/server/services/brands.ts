import { prisma } from "@/server/db/prisma";
import { cached } from "@/server/utils/cache";
import { cacheKeys, CACHE_TTL } from "@/server/utils/cacheKeys";

export interface BrandDTO {
  id: string;
  slug: string;
  name: string;
  logoUrl: string | null;
}

async function queryAll(): Promise<BrandDTO[]> {
  return prisma.brand.findMany({
    select: { id: true, slug: true, name: true, logoUrl: true },
    orderBy: { name: "asc" },
  });
}

/** All brands (client groups A–Z). Cached 300s. */
export function list(): Promise<BrandDTO[]> {
  return cached(cacheKeys.brandsAll(), CACHE_TTL.brands, queryAll);
}
