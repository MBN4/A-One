"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { adminApi, ApiError } from "@/components/admin/lib/adminApi";
import { formatPKR, formatDate } from "@/components/admin/lib/format";
import { OrderStatusBadge } from "@/components/admin/StatusBadge";
import { DataTable, Pagination, type Column } from "@/components/admin/DataTable";
import { PageHeader } from "@/components/ui/misc";
import { Input } from "@/components/ui/field";
import { cn } from "@/components/ui/cn";
import type { AdminOrderRow, OrderStatus } from "@/components/admin/lib/types";

const TABS: { label: string; value: string }[] = [
  { label: "All", value: "" },
  { label: "Pending", value: "PENDING" },
  { label: "Confirmed", value: "CONFIRMED" },
  { label: "Shipped", value: "SHIPPED" },
  { label: "Delivered", value: "DELIVERED" },
  { label: "Cancelled", value: "CANCELLED" },
];

function useDebounced<T>(value: T, ms = 350): T {
  const [v, setV] = React.useState(value);
  React.useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export default function OrdersPage() {
  const [status, setStatus] = React.useState("");
  const [search, setSearch] = React.useState("");
  const [page, setPage] = React.useState(1);
  const q = useDebounced(search);

  React.useEffect(() => setPage(1), [status, q]);

  const params = { status: status || undefined, q: q || undefined, page: String(page) };
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["admin", "orders", params],
    queryFn: () => adminApi.orders.list(params),
    placeholderData: keepPreviousData,
  });

  const columns: Column<AdminOrderRow>[] = [
    {
      key: "orderNumber",
      header: "Order #",
      render: (o) => (
        <Link href={`/admin/orders/${o.id}`} className="font-medium text-neutral-900 hover:underline">
          {o.orderNumber}
        </Link>
      ),
    },
    { key: "phone", header: "Phone", render: (o) => o.phone },
    { key: "items", header: "Items", render: (o) => o.itemCount },
    { key: "total", header: "Total", render: (o) => formatPKR(o.total) },
    {
      key: "status",
      header: "Status",
      render: (o) => <OrderStatusBadge status={o.status as OrderStatus} />,
    },
    { key: "date", header: "Date", render: (o) => <span className="text-neutral-500">{formatDate(o.createdAt)}</span> },
  ];

  return (
    <div>
      <PageHeader title="Orders" description="COD & online orders" />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1 rounded-lg border border-neutral-200 bg-white p-1">
          {TABS.map((t) => (
            <button
              key={t.value}
              onClick={() => setStatus(t.value)}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                status === t.value ? "bg-neutral-900 text-white" : "text-neutral-600 hover:bg-neutral-100"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        <Input
          placeholder="Search order # or phone…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-xs"
        />
      </div>

      {isError ? (
        <p className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
          {error instanceof ApiError ? error.message : "Failed to load orders"}
        </p>
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={data?.items ?? []}
            loading={isLoading}
            rowKey={(o) => o.id}
            emptyTitle="No orders found"
          />
          {data && (
            <Pagination page={data.page} totalPages={data.totalPages} total={data.total} onPage={setPage} />
          )}
        </>
      )}
    </div>
  );
}
