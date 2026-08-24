import { prisma } from "@/server/db/prisma";
import { cached } from "@/server/utils/cache";
import { cacheKeys, CACHE_TTL } from "@/server/utils/cacheKeys";

export interface PageDTO {
  id: string;
  slug: string;
  title: string;
  body: string;
  metaTitle: string | null;
  metaDescription: string | null;
  updatedAt: string;
}

async function queryBySlug(slug: string): Promise<PageDTO | null> {
  const page = await prisma.page.findUnique({
    where: { slug },
    select: {
      id: true,
      slug: true,
      title: true,
      body: true,
      metaTitle: true,
      metaDescription: true,
      updatedAt: true,
    },
  });
  if (!page) return null;
  return { ...page, updatedAt: page.updatedAt.toISOString() };
}

/** A CMS page by slug. Cached 300s. Returns null when unknown. */
export function getBySlug(slug: string): Promise<PageDTO | null> {
  return cached(cacheKeys.pageDetail(slug), CACHE_TTL.page, () => queryBySlug(slug));
}

/** All page slugs, for `generateStaticParams`. Small table — no pagination needed. */
export async function listSlugs(): Promise<string[]> {
  const rows = await prisma.page.findMany({ select: { slug: true } });
  return rows.map((r) => r.slug);
}
