import { Prisma } from "@prisma/client";
import { prisma } from "@/server/db/prisma";
import {
  parsePagination,
  paginate,
  type Paginated,
} from "@/server/utils/pagination";
import {
  productCardSelect,
  toProductCard,
  type ProductCardDTO,
} from "./products";

/**
 * Product search over title + description + brand name.
 *
 * v1 strategy: Postgres full-text (`websearch_to_tsquery`) OR'd with an ILIKE
 * substring match so short/partial queries still return results ("typo
 * tolerant-ish"). All user input is passed as bound parameters via
 * `Prisma.sql` tagged templates — never string-concatenated — so it is
 * SQL-injection safe.
 */
export async function query(
  q: string,
  opts: { page?: string; pageSize?: string } = {}
): Promise<Paginated<ProductCardDTO> & { q: string }> {
  const { page, pageSize, skip, take } = parsePagination(opts.page, opts.pageSize);
  const term = q.trim();

  if (!term) {
    return { ...paginate<ProductCardDTO>([], 0, page, pageSize), q: term };
  }

  const like = `%${term}%`;
  const match = Prisma.sql`
    p.status = 'ACTIVE'::"ProductStatus" AND (
      to_tsvector('english',
        coalesce(p.title,'') || ' ' || coalesce(p.description,'') || ' ' || coalesce(b.name,'')
      ) @@ websearch_to_tsquery('english', ${term})
      OR p.title ILIKE ${like}
      OR b.name ILIKE ${like}
    )`;

  const [idRows, countRows] = await Promise.all([
    prisma.$queryRaw<{ id: string }[]>(Prisma.sql`
      SELECT p.id
      FROM "Product" p
      LEFT JOIN "Brand" b ON b.id = p."brandId"
      WHERE ${match}
      ORDER BY p."createdAt" DESC
      LIMIT ${take} OFFSET ${skip}
    `),
    prisma.$queryRaw<{ count: bigint }[]>(Prisma.sql`
      SELECT count(*)::bigint AS count
      FROM "Product" p
      LEFT JOIN "Brand" b ON b.id = p."brandId"
      WHERE ${match}
    `),
  ]);

  const total = Number(countRows[0]?.count ?? 0);
  const ids = idRows.map((r) => r.id);

  if (ids.length === 0) {
    return { ...paginate<ProductCardDTO>([], total, page, pageSize), q: term };
  }

  const rows = await prisma.product.findMany({
    where: { id: { in: ids } },
    select: productCardSelect,
  });

  // Preserve the relevance/order returned by the raw query.
  const byId = new Map(rows.map((r) => [r.id, r]));
  const items = ids
    .map((id) => byId.get(id))
    .filter((r): r is NonNullable<typeof r> => Boolean(r))
    .map(toProductCard);

  return { ...paginate(items, total, page, pageSize), q: term };
}
