/** Slug helpers shared by admin write services + the CSV importer. */

/** Convert an arbitrary string into a URL-safe slug. */
export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "") // strip diacritics
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-") // non-alphanumerics → hyphen
    .replace(/^-+|-+$/g, "") // trim leading/trailing hyphens
    .replace(/-{2,}/g, "-"); // collapse repeats
}

/**
 * Ensure a slug is unique by appending `-2`, `-3`, … until `exists` reports
 * free. `exists(slug)` should return true when the slug is already taken by a
 * different record.
 */
export async function ensureUniqueSlug(
  base: string,
  exists: (slug: string) => Promise<boolean>
): Promise<string> {
  const root = slugify(base) || "item";
  let candidate = root;
  let n = 2;
  // Bounded loop guards against pathological collisions.
  while (await exists(candidate)) {
    candidate = `${root}-${n}`;
    n += 1;
    if (n > 1000) {
      candidate = `${root}-${Date.now().toString(36)}`;
      break;
    }
  }
  return candidate;
}
