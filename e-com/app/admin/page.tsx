"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { adminApi } from "@/components/admin/lib/adminApi";
import { formatPKR, formatDate } from "@/components/admin/lib/format";
import { OrderStatusBadge } from "@/components/admin/StatusBadge";
import { Card, CardBody, CardHeader, PageHeader, Skeleton, EmptyState } from "@/components/ui/misc";

export default function DashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin", "dashboard"],
    queryFn: adminApi.dashboard,
  });

  const stats = [
    { label: "Total orders", value: data ? String(data.totalOrders) : null },
    { label: "Revenue this month", value: data ? formatPKR(data.revenueThisMonth) : null },
    { label: "Pending orders", value: data ? String(data.pendingCount) : null },
    { label: "Low-stock variants", value: data ? String(data.lowStockCount) : null },
  ];

  return (
    <div>
      <PageHeader title="Dashboard" description="Store overview at a glance" />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardBody>
              <p className="text-sm text-neutral-500">{s.label}</p>
              {isLoading || s.value === null ? (
                <Skeleton className="mt-2 h-7 w-24" />
              ) : (
                <p className="mt-1 text-2xl font-semibold text-neutral-900">{s.value}</p>
              )}
            </CardBody>
          </Card>
        ))}
      </div>

      <Card className="mt-6">
        <CardHeader>
          <h2 className="font-semibold text-neutral-900">Recent orders</h2>
        </CardHeader>
        <CardBody className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : !data || data.recentOrders.length === 0 ? (
            <div className="p-5">
              <EmptyState title="No orders yet" hint="Orders will appear here as they come in." />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-neutral-200 text-left text-xs uppercase text-neutral-500">
                    <th className="px-5 py-3 font-medium">Order #</th>
                    <th className="px-5 py-3 font-medium">Total</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                    <th className="px-5 py-3 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentOrders.map((o) => (
                    <tr key={o.id} className="border-b border-neutral-100 hover:bg-neutral-50">
                      <td className="px-5 py-3">
                        <Link
                          href={`/admin/orders/${o.id}`}
                          className="font-medium text-neutral-900 hover:underline"
                        >
                          {o.orderNumber}
                        </Link>
                      </td>
                      <td className="px-5 py-3">{formatPKR(o.total)}</td>
                      <td className="px-5 py-3">
                        <OrderStatusBadge status={o.status} />
                      </td>
                      <td className="px-5 py-3 text-neutral-500">{formatDate(o.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
