import type { OrderStatus } from "@prisma/client";

/**
 * Allowed forward order-status transitions.
 * PENDING → CONFIRMED → SHIPPED → DELIVERED, and any non-terminal state may be
 * CANCELLED. DELIVERED and CANCELLED are terminal (no outgoing transitions).
 */
export const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED", "CANCELLED"],
  DELIVERED: [],
  CANCELLED: [],
};

/** True if `next` is a legal transition from `current`. */
export function canTransition(current: OrderStatus, next: OrderStatus): boolean {
  return ORDER_TRANSITIONS[current].includes(next);
}
