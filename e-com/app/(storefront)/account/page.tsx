"use client";

import * as React from "react";
import Link from "next/link";
import { useAuth } from "@/components/storefront/lib/useAuth";
import { storefrontApi } from "@/components/storefront/lib/api";
import { formatPKR } from "@/components/storefront/lib/format";
import type { AccountOrderSummary } from "@/components/storefront/lib/api";

const STATUS_COLORS: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-800",
  CONFIRMED: "bg-blue-100 text-blue-800",
  SHIPPED: "bg-purple-100 text-purple-800",
  DELIVERED: "bg-green-100 text-green-800",
  CANCELLED: "bg-red-100 text-red-800",
};

function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
        STATUS_COLORS[status] ?? "bg-black/10 text-text-primary"
      }`}
    >
      {status.toLowerCase()}
    </span>
  );
}

export default function AccountOverviewPage() {
  const { customer } = useAuth();
  const [recentOrder, setRecentOrder] = React.useState<AccountOrderSummary | null | undefined>(
    undefined
  );

  React.useEffect(() => {
    storefrontApi.account.orders
      .list({ page: 1, pageSize: 1 })
      .then((r) => setRecentOrder(r.items[0] ?? null))
      .catch(() => setRecentOrder(null));
  }, []);

  if (!customer) return null;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-heading text-2xl font-bold text-text-primary">
          Hi, {customer.name.split(" ")[0]}
        </h1>
        <p className="mt-1 text-sm text-text-muted">Welcome to your Skin Store account.</p>
      </div>

      {/* Quick links */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { href: "/account/orders", label: "My Orders", desc: "Track your orders" },
          { href: "/account/addresses", label: "Addresses", desc: "Manage delivery addresses" },
          { href: "/account/wishlist", label: "Wishlist", desc: "Saved products" },
          { href: "/account/profile", label: "Profile", desc: "Update your details" },
        ].map(({ href, label, desc }) => (
          <Link
            key={href}
            href={href}
            className="rounded-card border border-border bg-surface p-5 transition-shadow hover:shadow-card"
          >
            <p className="font-medium text-text-primary">{label}</p>
            <p className="mt-0.5 text-xs text-text-muted">{desc}</p>
          </Link>
        ))}
      </div>

      {/* Most recent order */}
      <div>
        <h2 className="font-heading text-lg font-semibold text-text-primary">Recent order</h2>
        {recentOrder === undefined ? (
          <div className="mt-3 h-20 animate-pulse rounded-card bg-black/5" />
        ) : recentOrder === null ? (
          <div className="mt-3 rounded-card border border-border bg-surface px-5 py-8 text-center text-sm text-text-muted">
            You haven&apos;t placed any orders yet.{" "}
            <Link href="/collections" className="text-text-primary underline hover:text-accent-dark">
              Start shopping
            </Link>
          </div>
        ) : (
          <Link
            href={`/account/orders/${recentOrder.orderNumber}`}
            className="mt-3 flex items-center justify-between rounded-card border border-border bg-surface px-5 py-4 transition-shadow hover:shadow-card"
          >
            <div>
              <p className="text-sm font-medium text-text-primary">#{recentOrder.orderNumber}</p>
              <p className="mt-0.5 text-xs text-text-muted">
                {recentOrder.itemCount} item{recentOrder.itemCount !== 1 ? "s" : ""} ·{" "}
                {formatPKR(recentOrder.total)}
              </p>
            </div>
            <StatusBadge status={recentOrder.status} />
          </Link>
        )}
      </div>
    </div>
  );
}
