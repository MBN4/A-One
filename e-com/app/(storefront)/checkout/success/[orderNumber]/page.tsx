"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { storefrontApi } from "@/components/storefront/lib/api";
import { useStore } from "@/components/storefront/StoreProvider";
import { formatPKR } from "@/components/storefront/lib/format";
import { Container } from "@/components/storefront/ui/Container";
import { Button } from "@/components/storefront/ui/Button";
import type { AccountOrderDetail } from "@/components/storefront/lib/api";


type OrderConfirm = Omit<AccountOrderDetail, "phone">;

export default function OrderSuccessPage() {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const { me } = useStore();
  const [order, setOrder] = React.useState<OrderConfirm | null | "loading">("loading");

  React.useEffect(() => {
    storefrontApi
      .orderConfirmation(orderNumber)
      .then((r) => setOrder(r.order as OrderConfirm))
      .catch(() => setOrder(null));
  }, [orderNumber]);

  if (order === "loading") {
    return (
      <Container className="py-12">
        <div className="mx-auto max-w-xl space-y-4">
          <div className="h-8 w-64 animate-pulse rounded bg-black/10" />
          <div className="h-48 animate-pulse rounded-card bg-black/5" />
        </div>
      </Container>
    );
  }

  if (!order) {
    return (
      <Container className="py-12 text-center">
        <p className="text-sm text-text-muted">Order not found.</p>
        <Link href="/" className="mt-4 inline-block text-sm text-accent-dark underline">
          Return to home
        </Link>
      </Container>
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

  return (
    <Container className="py-12">
      <div className="mx-auto max-w-xl">
        {/* Thank-you header */}
        <div className="text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-3xl">
            ✓
          </div>
          <h1 className="mt-4 font-heading text-2xl font-bold text-text-primary">
            Thank you, {addr.name.split(" ")[0]}!
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            Your order has been received.
          </p>
          <p className="mt-1 text-sm font-medium text-text-primary">
            Order #{order.orderNumber}
          </p>
        </div>

        {/* Call/SMS confirmation notice — prominent */}
        <div className="mt-6 rounded-card border border-accent/30 bg-accent/5 px-5 py-4 text-center">
          <p className="text-sm font-medium text-accent-dark">
            📞 We&apos;ll call or SMS you to confirm this order before dispatch.
          </p>
          <p className="mt-1 text-xs text-text-muted">
            Please keep your phone ({addr.phone}) available.
          </p>
        </div>

        {/* Order items */}
        <div className="mt-6 rounded-card border border-border bg-surface">
          <div className="border-b border-border px-5 py-3">
            <h2 className="text-sm font-semibold text-text-primary">Items ordered</h2>
          </div>
          <ul className="divide-y divide-border">
            {order.items.map((item) => (
              <li key={item.id} className="flex items-center justify-between px-5 py-3 text-sm">
                <span className="text-text-primary">
                  {item.title}{" "}
                  <span className="text-text-muted">× {item.qty}</span>
                </span>
                <span className="font-medium text-text-primary">
                  {formatPKR(item.price * item.qty)}
                </span>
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
            <div className="flex justify-between border-t border-border pt-2 font-semibold text-text-primary">
              <span>
                Total (
                {order.paymentMethod === "COD"
                  ? "COD"
                  : order.paymentMethod === "JAZZCASH"
                  ? "JazzCash"
                  : order.paymentMethod === "EASYPAISA"
                  ? "Easypaisa"
                  : order.paymentMethod}
                )
              </span>
              <span>{formatPKR(order.total)}</span>
            </div>
          </div>
        </div>

        {/* Delivery address */}
        <div className="mt-4 rounded-card border border-border bg-surface px-5 py-4">
          <h2 className="text-sm font-semibold text-text-primary">Delivery to</h2>
          <div className="mt-2 text-sm text-text-muted">
            <p className="font-medium text-text-primary">{addr.name}</p>
            <p>{addr.line1}</p>
            <p>{addr.city}</p>
          </div>
        </div>

        {addr.notes && (
          <div className="mt-4 rounded-card border border-border bg-surface px-5 py-4">
            <h2 className="text-sm font-semibold text-text-primary">Order notes</h2>
            <p className="mt-1 text-sm text-text-muted">{addr.notes}</p>
          </div>
        )}

        {/* CTAs */}
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          {me ? (
            <Link href="/account/orders">
              <Button variant="primary">View my orders</Button>
            </Link>
          ) : (
            <Link href="/account/register?redirect=/account/orders">
              <Button variant="primary">Create account to track orders</Button>
            </Link>
          )}
          <Link href="/">
            <Button variant="outline">Continue shopping</Button>
          </Link>
        </div>
      </div>
    </Container>
  );
}
