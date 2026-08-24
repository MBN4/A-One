import { prisma } from "@/server/db/prisma";
import { HttpError } from "@/server/utils/httpError";
import { toProductCard, productCardSelect, type ProductCardDTO } from "./products";

/** List the customer's wishlist as product cards (most recently added first).
 *  WishlistItem has no product relation in the schema, so we resolve product
 *  ids first and then fetch the cards, preserving wishlist order. */
export async function list(customerId: string): Promise<ProductCardDTO[]> {
  const entries = await prisma.wishlistItem.findMany({
    where: { customerId },
    select: { productId: true },
    orderBy: { id: "desc" },
  });
  const ids = entries.map((e) => e.productId);
  if (ids.length === 0) return [];

  const products = await prisma.product.findMany({
    where: { id: { in: ids } },
    select: productCardSelect,
  });
  const byId = new Map(products.map((p) => [p.id, p]));
  return ids
    .map((id) => byId.get(id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .map(toProductCard);
}

/** Add a product to the wishlist (idempotent). Rejects unknown products. */
export async function add(customerId: string, productId: string): Promise<{ ok: true }> {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true },
  });
  if (!product) throw new HttpError(422, "Product does not exist");

  await prisma.wishlistItem.upsert({
    where: { customerId_productId: { customerId, productId } },
    create: { customerId, productId },
    update: {},
  });
  return { ok: true };
}

/** Remove a product from the wishlist (idempotent). */
export async function remove(customerId: string, productId: string): Promise<{ ok: true }> {
  await prisma.wishlistItem.deleteMany({ where: { customerId, productId } });
  return { ok: true };
}
