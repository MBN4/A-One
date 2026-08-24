"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { adminApi, ApiError } from "@/components/admin/lib/adminApi";
import { formatPKR, formatDateTime } from "@/components/admin/lib/format";
import { OrderStatusBadge } from "@/components/admin/StatusBadge";
import { PageHeader, Card, CardBody, CardHeader, Skeleton } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import type { OrderStatus } from "@/components/admin/lib/types";

const NEXT: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED", "CANCELLED"],
  DELIVERED: [],
  CANCELLED: [],
};

// The "CONFIRMED" step reflects the call/SMS confirmation of a COD order.
const ACTION_LABEL: Partial<Record<OrderStatus, string>> = {
  CONFIRMED: "Confirm (call/SMS)",
  SHIPPED: "Mark shipped",
  DELIVERED: "Mark delivered",
  CANCELLED: "Cancel order",
};

export default function OrderDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const qc = useQueryClient();

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["admin", "order", id],
    queryFn: () => adminApi.orders.get(id),
  });
  const order = data?.order;

  const [tracking, setTracking] = React.useState("");
  React.useEffect(() => {
    if (order) setTracking(order.trackingNumber ?? "");
  }, [order]);

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["admin", "order", id] });
    qc.invalidateQueries({ queryKey: ["admin", "orders"] });
    qc.invalidateQueries({ queryKey: ["admin", "dashboard"] });
  };

  const statusMut = useMutation({
    mutationFn: (status: OrderStatus) => adminApi.orders.updateStatus(id, status),
    onSuccess: (_r, status) => {
      toast.success(`Order → ${status}`);
      invalidate();
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Update failed"),
  });

  const trackMut = useMutation({
    mutationFn: () => adminApi.orders.setTracking(id, tracking.trim()),
    onSuccess: () => {
      toast.success("Tracking saved");
      invalidate();
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Update failed"),
  });

  if (isLoading) return <Skeleton className="h-96 w-full" />;
  if (isError || !order)
    return (
      <p className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
        {error instanceof ApiError ? error.message : "Failed to load order"}
      </p>
    );

  const addr = order.shippingAddr;

  return (
    <div>
      <PageHeader
        title={`Order ${order.orderNumber}`}
        description={formatDateTime(order.createdAt)}
        actions={<OrderStatusBadge status={order.status} />}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <h2 className="font-semibold">Items</h2>
            </CardHeader>
            <CardBody className="p-0">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-neutral-200 text-left text-xs uppercase text-neutral-500">
                    <th className="px-5 py-3 font-medium">Product</th>
                    <th className="px-5 py-3 font-medium">Price</th>
                    <th className="px-5 py-3 font-medium">Qty</th>
                    <th className="px-5 py-3 text-right font-medium">Line total</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((it) => (
                    <tr key={it.id} className="border-b border-neutral-100 last:border-0">
                      <td className="px-5 py-3">{it.title}</td>
                      <td className="px-5 py-3">{formatPKR(it.price)}</td>
                      <td className="px-5 py-3">{it.qty}</td>
                      <td className="px-5 py-3 text-right">{formatPKR(it.price * it.qty)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="space-y-1 border-t border-neutral-200 px-5 py-4 text-sm">
                <Row label="Subtotal" value={formatPKR(order.subtotal)} />
                <Row label="Shipping" value={order.shipping === 0 ? "Free" : formatPKR(order.shipping)} />
                <div className="mt-2 flex justify-between border-t border-neutral-200 pt-2 text-base font-semibold">
                  <span>Total</span>
                  <span>{formatPKR(order.total)}</span>
                </div>
              </div>
            </CardBody>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <h2 className="font-semibold">Status</h2>
            </CardHeader>
            <CardBody>
              {NEXT[order.status].length === 0 ? (
                <p className="text-sm text-neutral-500">
                  This order is {order.status.toLowerCase()} (final state).
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {NEXT[order.status].map((next) => (
                    <Button
                      key={next}
                      variant={next === "CANCELLED" ? "destructive" : "default"}
                      loading={statusMut.isPending && statusMut.variables === next}
                      disabled={statusMut.isPending}
                      onClick={() => statusMut.mutate(next)}
                    >
                      {ACTION_LABEL[next] ?? next}
                    </Button>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="font-semibold">Fulfilment</h2>
            </CardHeader>
            <CardBody>
              <label className="mb-1.5 block text-sm font-medium text-neutral-700">Tracking number</label>
              <div className="flex gap-2">
                <Input value={tracking} onChange={(e) => setTracking(e.target.value)} placeholder="e.g. TCS-12345" />
                <Button
                  variant="outline"
                  loading={trackMut.isPending}
                  disabled={!tracking.trim()}
                  onClick={() => trackMut.mutate()}
                >
                  Save
                </Button>
              </div>
              <p className="mt-2 text-xs text-neutral-500">Payment: {order.paymentMethod}</p>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="font-semibold">Customer & shipping</h2>
            </CardHeader>
            <CardBody className="text-sm text-neutral-700">
              {order.customer && (
                <p className="mb-2">
                  <span className="text-neutral-500">Account: </span>
                  {order.customer.name} ({order.customer.email})
                </p>
              )}
              <p>{addr?.name}</p>
              <p>{addr?.line1}</p>
              <p>{addr?.city}</p>
              <p>{addr?.phone ?? order.phone}</p>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-neutral-600">
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}
