import { prisma } from "@/server/db/prisma";
import { computeShipping } from "@/server/utils/pricing";
import type { CartSyncInput } from "@/server/validators/cart";

export interface CartLine {
  productId: string;
  slug: string;
  title: string;
  qty: number;
  /** Authoritative unit price from the DB (never the client's). */
  price: number;
  lineTotal: number;
  image: { url: string; alt: string | null } | null;
}

export interface CartUnavailable {
  productId: string;
  reason: "not_found" | "unavailable"; // DRAFT/SOLD_OUT or missing
}

export interface CartSyncResult {
  items: CartLine[];
  unavailable: CartUnavailable[];
  subtotal: number;
  shipping: number;
  total: number;
}

/**
 * Reconcile a client cart against the DB. Prices are ALWAYS re-fetched
 * server-side — the client-supplied price (if any) is ignored. Products that
 * are missing or not purchasable (DRAFT / SOLD_OUT) are moved to `unavailable`
 * and excluded from totals.
 */
export async function sync(input: CartSyncInput): Promise<CartSyncResult> {
  const items: CartLine[] = [];
  const unavailable: CartUnavailable[] = [];

  if (input.items.length === 0) {
    return { items, unavailable, subtotal: 0, shipping: 0, total: 0 };
  }

  // De-duplicate by productId, summing quantities.
  const qtyByProduct = new Map<string, number>();
  for (const it of input.items) {
    qtyByProduct.set(it.productId, (qtyByProduct.get(it.productId) ?? 0) + it.qty);
  }
  const ids = Array.from(qtyByProduct.keys());

  const products = await prisma.product.findMany({
    where: { id: { in: ids } },
    select: {
      id: true,
      slug: true,
      title: true,
      price: true,
      status: true,
      images: {
        select: { url: true, alt: true },
        orderBy: { position: "asc" },
        take: 1,
      },
    },
  });
  const byId = new Map(products.map((p) => [p.id, p]));

  let subtotal = 0;
  for (const id of ids) {
    const p = byId.get(id);
    const qty = qtyByProduct.get(id)!;
    if (!p) {
      unavailable.push({ productId: id, reason: "not_found" });
      continue;
    }
    if (p.status !== "ACTIVE") {
      unavailable.push({ productId: id, reason: "unavailable" });
      continue;
    }
    const lineTotal = p.price * qty;
    subtotal += lineTotal;
    items.push({
      productId: p.id,
      slug: p.slug,
      title: p.title,
      qty,
      price: p.price,
      lineTotal,
      image: p.images[0] ?? null,
    });
  }

  const shipping = computeShipping(subtotal);
  return { items, unavailable, subtotal, shipping, total: subtotal + shipping };
}
