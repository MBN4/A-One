"use client";

import * as React from "react";
import Link from "next/link";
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

export default function OrdersPage() {
  const [orders, setOrders] = React.useState<AccountOrderSummary[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [page, setPage] = React.useState(1);
  const [totalPages, setTotalPages] = React.useState(1);

  React.useEffect(() => {
    setLoading(true);
    storefrontApi.account.orders
      .list({ page, pageSize: 10 })
      .then((r) => {
        setOrders(r.items);
        setTotalPages(r.totalPages);
      })
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  }, [page]);

  return (
    <div>
      <h1 className="font-heading text-2xl font-bold text-text-primary">My Orders</h1>

      {loading ? (
        <ul className="mt-4 space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <li key={i} className="h-20 animate-pulse rounded-card bg-black/5" />
          ))}
        </ul>
      ) : orders.length === 0 ? (
        <div className="mt-8 rounded-card border border-border bg-surface px-5 py-12 text-center">
          <p className="text-sm font-medium text-text-primary">No orders yet</p>
          <p className="mt-1 text-xs text-text-muted">Once you place an order it will appear here.</p>
          <Link
            href="/collections"
            className="mt-4 inline-block rounded-control border border-text-primary px-4 py-2 text-sm font-medium transition-colors hover:bg-text-primary hover:text-white"
          >
            Start shopping
          </Link>
        </div>
      ) : (
        <>
          <ul className="mt-4 divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
            {orders.map((order) => (
              <li key={order.id}>
                <Link
                  href={`/account/orders/${order.orderNumber}`}
                  className="flex items-center justify-between px-5 py-4 transition-colors hover:bg-black/3"
                >
                  <div>
                    <p className="text-sm font-medium text-text-primary">#{order.orderNumber}</p>
                    <p className="mt-0.5 text-xs text-text-muted">
                      {new Date(order.createdAt).toLocaleDateString("en-PK", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}{" "}
                      · {order.itemCount} item{order.itemCount !== 1 ? "s" : ""} ·{" "}
                      {formatPKR(order.total)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge status={order.status} />
                    <span className="text-xs text-text-muted">›</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>

          {totalPages > 1 && (
            <div className="mt-6 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="rounded-control border border-border px-3 py-1.5 text-sm disabled:opacity-50"
              >
                Previous
              </button>
              <span className="text-sm text-text-muted">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="rounded-control border border-border px-3 py-1.5 text-sm disabled:opacity-50"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
