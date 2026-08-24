export const DEFAULT_PAGE_SIZE = 24;
export const MAX_PAGE_SIZE = 60;

export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

/** Clamp/normalize page + pageSize from raw query values. */
export function parsePagination(
  pageRaw?: string | null,
  pageSizeRaw?: string | null
): { page: number; pageSize: number; skip: number; take: number } {
  const page = Math.max(1, Number.parseInt(pageRaw ?? "1", 10) || 1);
  const requested = Number.parseInt(pageSizeRaw ?? "", 10);
  const pageSize = Math.min(
    MAX_PAGE_SIZE,
    Math.max(1, Number.isFinite(requested) && requested > 0 ? requested : DEFAULT_PAGE_SIZE)
  );
  return { page, pageSize, skip: (page - 1) * pageSize, take: pageSize };
}

export function paginate<T>(items: T[], total: number, page: number, pageSize: number): Paginated<T> {
  return { items, page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}
