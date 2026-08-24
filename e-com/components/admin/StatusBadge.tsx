import { Badge } from "@/components/ui/misc";
import type { OrderStatus, ProductStatus } from "./lib/types";

const ORDER_TONE: Record<OrderStatus, React.ComponentProps<typeof Badge>["tone"]> = {
  PENDING: "amber",
  CONFIRMED: "blue",
  SHIPPED: "purple",
  DELIVERED: "green",
  CANCELLED: "red",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <Badge tone={ORDER_TONE[status]}>{status}</Badge>;
}

const PRODUCT_TONE: Record<ProductStatus, React.ComponentProps<typeof Badge>["tone"]> = {
  ACTIVE: "green",
  DRAFT: "neutral",
  SOLD_OUT: "red",
};

export function ProductStatusBadge({ status }: { status: ProductStatus }) {
  return <Badge tone={PRODUCT_TONE[status]}>{status.replace("_", " ")}</Badge>;
}
