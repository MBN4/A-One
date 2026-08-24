import { Prisma } from "@prisma/client";
import { prisma } from "@/server/db/prisma";
import { computeShipping } from "@/server/utils/pricing";
import { HttpError } from "@/server/utils/httpError";
import type { CreateOrderInput } from "@/server/validators/order";

export interface CreatedOrderDTO {
  id: string;
  orderNumber: string;
  status: string;
  subtotal: number;
  shipping: number;
  total: number;
  paymentMethod: string;
  items: { productId: string; title: string; price: number; qty: number }[];
  createdAt: Date;
}

/** Server-generated order number: SS-<base36 time>-<random>. Uniqueness is
 *  enforced by the DB unique constraint; creation retries on collision. */
function generateOrderNumber(): string {
  const time = Date.now().toString(36).toUpperCase();
  const rand = Math.floor(Math.random() * 36 ** 4)
    .toString(36)
    .toUpperCase()
    .padStart(4, "0");
  return `SS-${time}-${rand}`;
}

/**
 * Create an order. SECURITY: prices/totals are computed entirely server-side
 * from the DB — the client cannot influence them. Any referenced product that
 * is missing or not ACTIVE (DRAFT/SOLD_OUT) rejects the whole order (422).
 * Order + items are written atomically in a transaction.
 */
export async function create(
  input: CreateOrderInput,
  customerId?: string | null
): Promise<CreatedOrderDTO> {
  // Merge duplicate lines by productId.
  const qtyByProduct = new Map<string, number>();
  for (const it of input.items) {
    qtyByProduct.set(it.productId, (qtyByProduct.get(it.productId) ?? 0) + it.qty);
  }
  const ids = Array.from(qtyByProduct.keys());

  const products = await prisma.product.findMany({
    where: { id: { in: ids } },
    select: { id: true, title: true, price: true, status: true },
  });
  const byId = new Map(products.map((p) => [p.id, p]));

  // Validate every referenced product server-side.
  const lineData: { productId: string; title: string; price: number; qty: number }[] = [];
  let subtotal = 0;
  for (const id of ids) {
    const p = byId.get(id);
    if (!p) throw new HttpError(422, `Product ${id} does not exist`);
    if (p.status !== "ACTIVE") {
      throw new HttpError(422, `Product "${p.title}" is not available for purchase`);
    }
    const qty = qtyByProduct.get(id)!;
    subtotal += p.price * qty; // DB price only — client price is never read
    lineData.push({ productId: p.id, title: p.title, price: p.price, qty });
  }

  const shipping = computeShipping(subtotal);
  const total = subtotal + shipping;

  // Create with a unique orderNumber, retrying on the rare collision.
  const MAX_ATTEMPTS = 5;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const orderNumber = generateOrderNumber();
    try {
      const order = await prisma.$transaction(async (tx) => {
        return tx.order.create({
          data: {
            orderNumber,
            customerId: customerId ?? null,
            status: "PENDING",
            subtotal,
            shipping,
            total,
            paymentMethod: input.paymentMethod,
            phone: input.shipping.phone,
            shippingAddr: input.shipping as unknown as Prisma.InputJsonValue,
            items: { create: lineData },
          },
          select: {
            id: true,
            orderNumber: true,
            status: true,
            subtotal: true,
            shipping: true,
            total: true,
            paymentMethod: true,
            createdAt: true,
            items: { select: { productId: true, title: true, price: true, qty: true } },
          },
        });
      });
      return order;
    } catch (err) {
      // P2002 = unique constraint violation (orderNumber collision) — retry.
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === "P2002" &&
        attempt < MAX_ATTEMPTS
      ) {
        continue;
      }
      throw err;
    }
  }

  throw new HttpError(500, "Could not generate a unique order number");
}
