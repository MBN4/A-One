"use client";

import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { adminApi, ApiError } from "@/components/admin/lib/adminApi";
import { ProductForm } from "@/components/admin/ProductForm";
import { PageHeader, Skeleton } from "@/components/ui/misc";

export default function EditProductPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["admin", "product", id],
    queryFn: () => adminApi.products.get(id),
  });

  return (
    <div>
      <PageHeader title="Edit product" description={data?.product.title} />
      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : isError ? (
        <p className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
          {error instanceof ApiError ? error.message : "Failed to load product"}
        </p>
      ) : data ? (
        <ProductForm mode="edit" initial={data.product} />
      ) : null}
    </div>
  );
}
