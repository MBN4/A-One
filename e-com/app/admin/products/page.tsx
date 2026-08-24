"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { toast } from "sonner";
import { adminApi, ApiError } from "@/components/admin/lib/adminApi";
import { formatPKR } from "@/components/admin/lib/format";
import { ProductStatusBadge } from "@/components/admin/StatusBadge";
import { DataTable, Pagination, type Column } from "@/components/admin/DataTable";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { PageHeader } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import type { AdminProductRow } from "@/components/admin/lib/types";

function useDebounced<T>(value: T, ms = 350): T {
  const [v, setV] = React.useState(value);
  React.useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export default function ProductsListPage() {
  const qc = useQueryClient();
  const [search, setSearch] = React.useState("");
  const [status, setStatus] = React.useState("");
  const [brand, setBrand] = React.useState("");
  const [collection, setCollection] = React.useState("");
  const [page, setPage] = React.useState(1);
  const q = useDebounced(search);

  React.useEffect(() => setPage(1), [q, status, brand, collection]);

  const params = {
    q: q || undefined,
    status: status || undefined,
    brand: brand || undefined,
    collection: collection || undefined,
    page: String(page),
  };

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["admin", "products", params],
    queryFn: () => adminApi.products.list(params),
    placeholderData: keepPreviousData,
  });

  const { data: brandsData } = useQuery({
    queryKey: ["admin", "brands"],
    queryFn: adminApi.brands.list,
  });
  const { data: collectionsData } = useQuery({
    queryKey: ["admin", "collections"],
    queryFn: adminApi.collections.list,
  });

  const [toDelete, setToDelete] = React.useState<AdminProductRow | null>(null);
  const del = useMutation({
    mutationFn: (id: string) => adminApi.products.remove(id),
    onSuccess: () => {
      toast.success("Product deleted");
      setToDelete(null);
      qc.invalidateQueries({ queryKey: ["admin", "products"] });
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Delete failed"),
  });

  const columns: Column<AdminProductRow>[] = [
    {
      key: "image",
      header: "",
      className: "w-14",
      render: (p) =>
        p.image ? (
          <Image
            src={p.image}
            alt=""
            width={40}
            height={40}
            className="h-10 w-10 rounded object-cover"
            unoptimized
          />
        ) : (
          <div className="h-10 w-10 rounded bg-neutral-100" />
        ),
    },
    {
      key: "title",
      header: "Title",
      render: (p) => (
        <Link href={`/admin/products/${p.id}`} className="font-medium text-neutral-900 hover:underline">
          {p.title}
        </Link>
      ),
    },
    { key: "brand", header: "Brand", render: (p) => p.brand?.name ?? "—" },
    { key: "price", header: "Price", render: (p) => formatPKR(p.price) },
    { key: "status", header: "Status", render: (p) => <ProductStatusBadge status={p.status} /> },
    {
      key: "actions",
      header: "",
      className: "text-right",
      render: (p) => (
        <div className="flex justify-end gap-2">
          <Link href={`/admin/products/${p.id}`}>
            <Button variant="outline" size="sm">
              Edit
            </Button>
          </Link>
          <Button variant="ghost" size="sm" onClick={() => setToDelete(p)}>
            Delete
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Products"
        description="Manage your catalog"
        actions={
          <>
            <Link href="/admin/products/import">
              <Button variant="outline">Import CSV</Button>
            </Link>
            <Link href="/admin/products/new">
              <Button>New product</Button>
            </Link>
          </>
        }
      />

      <div className="mb-4 flex flex-wrap gap-2">
        <Input
          placeholder="Search title or SKU…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-xs"
        />
        <Select value={status} onChange={(e) => setStatus(e.target.value)} className="max-w-[160px]">
          <option value="">All statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="DRAFT">Draft</option>
          <option value="SOLD_OUT">Sold out</option>
        </Select>
        <Select value={brand} onChange={(e) => setBrand(e.target.value)} className="max-w-[180px]">
          <option value="">All brands</option>
          {brandsData?.brands.map((b) => (
            <option key={b.id} value={b.slug}>
              {b.name}
            </option>
          ))}
        </Select>
        <Select
          value={collection}
          onChange={(e) => setCollection(e.target.value)}
          className="max-w-[200px]"
        >
          <option value="">All collections</option>
          {collectionsData?.collections.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.title}
            </option>
          ))}
        </Select>
      </div>

      {isError ? (
        <p className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
          {error instanceof ApiError ? error.message : "Failed to load products"}
        </p>
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={data?.items ?? []}
            loading={isLoading}
            rowKey={(p) => p.id}
            emptyTitle="No products found"
            emptyHint="Try adjusting filters or create a new product."
          />
          {data && (
            <Pagination
              page={data.page}
              totalPages={data.totalPages}
              total={data.total}
              onPage={setPage}
            />
          )}
        </>
      )}

      <ConfirmDialog
        open={!!toDelete}
        message={`Delete "${toDelete?.title}"? This cannot be undone.`}
        loading={del.isPending}
        onConfirm={() => toDelete && del.mutate(toDelete.id)}
        onClose={() => setToDelete(null)}
      />
    </div>
  );
}
