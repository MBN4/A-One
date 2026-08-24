"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { storefrontApi } from "@/components/storefront/lib/api";
import { formatPKR } from "@/components/storefront/lib/format";
import type { AccountOrderDetail } from "@/components/storefront/lib/api";


const STATUS_COLORS: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-800",
  CONFIRMED: "bg-blue-100 text-blue-800",
  SHIPPED: "bg-purple-100 text-purple-800",
  DELIVERED: "bg-green-100 text-green-800",
  CANCELLED: "bg-red-100 text-red-800",
};

const STATUS_STEPS = ["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED"];

export default function OrderDetailPage() {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const [order, setOrder] = React.useState<AccountOrderDetail | null | "loading">("loading");

  React.useEffect(() => {
    storefrontApi.account.orders
      .get(orderNumber)
      .then((r) => setOrder(r.order))
      .catch(() => setOrder(null));
  }, [orderNumber]);

  if (order === "loading") {
    return (
      <div className="space-y-4">
        <div className="h-8 w-64 animate-pulse rounded bg-black/10" />
        <div className="h-48 animate-pulse rounded-card bg-black/5" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="rounded-card border border-border bg-surface px-5 py-12 text-center">
        <p className="text-sm font-medium text-text-primary">Order not found</p>
        <Link
          href="/account/orders"
          className="mt-3 inline-block text-sm text-accent-dark underline"
        >
          Back to orders
        </Link>
      </div>
    );
  }

  const addr = order.shippingAddr as {
    name: string;
    phone: string;
    city: string;
    line1: string;
    email?: string;
    notes?: string;
  };

  const statusIdx = order.status === "CANCELLED" ? -1 : STATUS_STEPS.indexOf(order.status);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/account/orders" className="text-xs text-text-muted hover:underline">
            ← All orders
          </Link>
          <h1 className="mt-1 font-heading text-xl font-bold text-text-primary">
            Order #{order.orderNumber}
          </h1>
          <p className="text-xs text-text-muted">
            Placed{" "}
            {new Date(order.createdAt).toLocaleDateString("en-PK", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </p>
        </div>
        <span
          className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium capitalize ${
            STATUS_COLORS[order.status] ?? "bg-black/10 text-text-primary"
          }`}
        >
          {order.status.toLowerCase()}
        </span>
      </div>

      {/* Status timeline */}
      {order.status !== "CANCELLED" && (
        <div className="rounded-card border border-border bg-surface px-5 py-4">
          <div className="flex items-center gap-0">
            {STATUS_STEPS.map((step, i) => (
              <React.Fragment key={step}>
                <div className="flex flex-col items-center">
                  <div
                    className={`h-3 w-3 rounded-full border-2 ${
                      i <= statusIdx
                        ? "border-accent bg-accent"
                        : "border-border bg-surface"
                    }`}
                  />
                  <span
                    className={`mt-1 text-[10px] capitalize ${
                      i <= statusIdx ? "font-medium text-text-primary" : "text-text-muted"
                    }`}
                  >
                    {step.toLowerCase()}
                  </span>
                </div>
                {i < STATUS_STEPS.length - 1 && (
                  <div
                    className={`h-0.5 flex-1 ${i < statusIdx ? "bg-accent" : "bg-border"}`}
                  />
                )}
              </React.Fragment>
            ))}
          </div>
          {order.trackingNumber && (
            <p className="mt-3 text-xs text-text-muted">
              Tracking: <span className="font-mono font-medium text-text-primary">{order.trackingNumber}</span>
            </p>
          )}
        </div>
      )}

      {/* Items */}
      <div className="rounded-card border border-border bg-surface">
        <div className="border-b border-border px-5 py-3">
          <h2 className="text-sm font-semibold text-text-primary">Items</h2>
        </div>
        <ul className="divide-y divide-border">
          {order.items.map((item) => (
            <li key={item.id} className="flex items-center justify-between px-5 py-3">
              <div>
                <p className="text-sm font-medium text-text-primary">{item.title}</p>
                <p className="text-xs text-text-muted">Qty: {item.qty}</p>
              </div>
              <p className="text-sm font-medium text-text-primary">
                {formatPKR(item.price * item.qty)}
              </p>
            </li>
          ))}
        </ul>
        <div className="space-y-1 border-t border-border px-5 py-3 text-sm">
          <div className="flex justify-between text-text-muted">
            <span>Subtotal</span>
            <span>{formatPKR(order.subtotal)}</span>
          </div>
          <div className="flex justify-between text-text-muted">
            <span>Shipping</span>
            <span>{order.shipping === 0 ? "Free" : formatPKR(order.shipping)}</span>
          </div>
          <div className="flex justify-between font-semibold text-text-primary">
            <span>Total</span>
            <span>{formatPKR(order.total)}</span>
          </div>
        </div>
      </div>

      {/* Delivery */}
      <div className="rounded-card border border-border bg-surface px-5 py-4">
        <h2 className="text-sm font-semibold text-text-primary">Delivery address</h2>
        <div className="mt-2 text-sm text-text-muted">
          <p className="font-medium text-text-primary">{addr.name}</p>
          <p>{addr.line1}</p>
          <p>{addr.city}</p>
          <p>{addr.phone}</p>
        </div>
      </div>

      {addr.notes && (
        <div className="rounded-card border border-border bg-surface px-5 py-4">
          <h2 className="text-sm font-semibold text-text-primary">Order notes</h2>
          <p className="mt-1 text-sm text-text-muted">{addr.notes}</p>
        </div>
      )}
    </div>
  );
}
