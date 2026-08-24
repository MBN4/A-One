import type { NextRequest } from "next/server";
import type { Prisma, OrderStatus } from "@prisma/client";
import { prisma } from "@/server/db/prisma";
import { requireAdmin } from "@/server/services/auth/adminAuth";
import { HttpError, notFound } from "@/server/utils/httpError";
import { parsePagination, paginate, type Paginated } from "@/server/utils/pagination";
import { ORDER_TRANSITIONS, canTransition } from "@/server/utils/orderStatus";
import { notifyOrderStatusChanged } from "@/server/services/notifications";
import type {
  UpdateOrderStatusInput,
  SetTrackingInput,
} from "@/server/validators/admin";

interface ShippingAddrShape {
  name?: string;
  email?: string;
}

function shippingContact(shippingAddr: unknown): { customerName: string; email?: string | null } {
  const addr = (shippingAddr ?? {}) as ShippingAddrShape;
  return { customerName: addr.name ?? "Customer", email: addr.email ?? null };
}

export interface AdminOrderRow {
  id: string;
  orderNumber: string;
  status: string;
  total: number;
  phone: string;
  itemCount: number;
  createdAt: Date;
}

export interface AdminOrderListParams {
  status?: string;
  q?: string; // orderNumber or phone
  page?: string;
  pageSize?: string;
}

export async function list(
  req: NextRequest,
  params: AdminOrderListParams
): Promise<Paginated<AdminOrderRow>> {
  await requireAdmin(req);
  const { page, pageSize, skip, take } = parsePagination(params.page, params.pageSize);

  const where: Prisma.OrderWhereInput = {};
  if (params.status) where.status = params.status as OrderStatus;
  if (params.q) {
    where.OR = [
      { orderNumber: { contains: params.q, mode: "insensitive" } },
      { phone: { contains: params.q, mode: "insensitive" } },
    ];
  }

  const [rows, total] = await Promise.all([
    prisma.order.findMany({
      where,
      select: {
        id: true,
        orderNumber: true,
        status: true,
        total: true,
        phone: true,
        createdAt: true,
        _count: { select: { items: true } },
      },
      orderBy: { createdAt: "desc" },
      skip,
      take,
    }),
    prisma.order.count({ where }),
  ]);

  const items: AdminOrderRow[] = rows.map((r) => ({
    id: r.id,
    orderNumber: r.orderNumber,
    status: r.status,
    total: r.total,
    phone: r.phone,
    itemCount: r._count.items,
    createdAt: r.createdAt,
  }));
  return paginate(items, total, page, pageSize);
}

export async function getById(req: NextRequest, id: string) {
  await requireAdmin(req);
  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: true, customer: { select: { id: true, name: true, email: true } } },
  });
  if (!order) throw notFound("Order not found");
  return order;
}

export async function updateStatus(
  req: NextRequest,
  id: string,
  input: UpdateOrderStatusInput
) {
  await requireAdmin(req);
  const order = await prisma.order.findUnique({
    where: { id },
    select: { status: true, orderNumber: true, phone: true, shippingAddr: true, trackingNumber: true },
  });
  if (!order) throw notFound("Order not found");

  const current = order.status;
  const next = input.status;

  if (current === next) {
    return prisma.order.findUnique({ where: { id }, include: { items: true } });
  }
  if (!canTransition(current, next)) {
    throw new HttpError(
      422,
      `Invalid status transition: ${current} → ${next}. Allowed from ${current}: ${
        ORDER_TRANSITIONS[current].join(", ") || "none (terminal)"
      }`
    );
  }

  const updated = await prisma.order.update({
    where: { id },
    data: { status: next },
    include: { items: true },
  });

  const { customerName, email } = shippingContact(order.shippingAddr);
  notifyOrderStatusChanged(
    { orderNumber: order.orderNumber, customerName, phone: order.phone, email, trackingNumber: order.trackingNumber },
    next
  );

  return updated;
}

export async function setTracking(
  req: NextRequest,
  id: string,
  input: SetTrackingInput
) {
  await requireAdmin(req);
  const order = await prisma.order.findUnique({
    where: { id },
    select: { orderNumber: true, phone: true, shippingAddr: true, status: true },
  });
  if (!order) throw notFound("Order not found");

  const updated = await prisma.order.update({
    where: { id },
    data: { trackingNumber: input.trackingNumber },
    include: { items: true },
  });

  if (order.status === "SHIPPED") {
    const { customerName, email } = shippingContact(order.shippingAddr);
    notifyOrderStatusChanged(
      { orderNumber: order.orderNumber, customerName, phone: order.phone, email, trackingNumber: input.trackingNumber },
      "SHIPPED"
    );
  }

  return updated;
}
