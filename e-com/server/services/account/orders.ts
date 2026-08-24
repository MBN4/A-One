import { prisma } from "@/server/db/prisma";
import { notFound } from "@/server/utils/httpError";

export interface AccountOrderSummary {
  id: string;
  orderNumber: string;
  status: string;
  total: number;
  subtotal: number;
  shipping: number;
  paymentMethod: string;
  createdAt: Date;
  itemCount: number;
}

export interface AccountOrderDetail {
  id: string;
  orderNumber: string;
  status: string;
  total: number;
  subtotal: number;
  shipping: number;
  paymentMethod: string;
  phone: string;
  shippingAddr: unknown;
  trackingNumber: string | null;
  createdAt: Date;
  items: { id: string; productId: string; title: string; price: number; qty: number }[];
}

export async function listOrders(
  customerId: string,
  opts: { page?: number; pageSize?: number } = {}
): Promise<{ items: AccountOrderSummary[]; total: number; page: number; pageSize: number; totalPages: number }> {
  const page = Math.max(1, opts.page ?? 1);
  const pageSize = Math.min(20, Math.max(1, opts.pageSize ?? 10));
  const skip = (page - 1) * pageSize;

  const [total, orders] = await Promise.all([
    prisma.order.count({ where: { customerId } }),
    prisma.order.findMany({
      where: { customerId },
      orderBy: { createdAt: "desc" },
      skip,
      take: pageSize,
      select: {
        id: true,
        orderNumber: true,
        status: true,
        total: true,
        subtotal: true,
        shipping: true,
        paymentMethod: true,
        createdAt: true,
        _count: { select: { items: true } },
      },
    }),
  ]);

  return {
    items: orders.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      status: o.status,
      total: o.total,
      subtotal: o.subtotal,
      shipping: o.shipping,
      paymentMethod: o.paymentMethod,
      createdAt: o.createdAt,
      itemCount: o._count.items,
    })),
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  };
}

/** Returns the order only if it belongs to the given customer. 404 otherwise (never leaks existence). */
export async function getOrder(
  customerId: string,
  orderNumber: string
): Promise<AccountOrderDetail> {
  const order = await prisma.order.findFirst({
    where: { orderNumber, customerId },
    select: {
      id: true,
      orderNumber: true,
      status: true,
      total: true,
      subtotal: true,
      shipping: true,
      paymentMethod: true,
      phone: true,
      shippingAddr: true,
      trackingNumber: true,
      createdAt: true,
      items: {
        select: { id: true, productId: true, title: true, price: true, qty: true },
        orderBy: { id: "asc" },
      },
    },
  });

  if (!order) throw notFound("Order not found");
  return order;
}

/** Public look-up by orderNumber — for the order confirmation page (guest + logged-in). */
export async function getOrderByNumber(orderNumber: string): Promise<AccountOrderDetail | null> {
  return prisma.order.findUnique({
    where: { orderNumber },
    select: {
      id: true,
      orderNumber: true,
      status: true,
      total: true,
      subtotal: true,
      shipping: true,
      paymentMethod: true,
      phone: true,
      shippingAddr: true,
      trackingNumber: true,
      createdAt: true,
      items: {
        select: { id: true, productId: true, title: true, price: true, qty: true },
        orderBy: { id: "asc" },
      },
    },
  });
}
