"use client";

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { toast } from "sonner";
import { adminApi, ApiError } from "@/components/admin/lib/adminApi";
import { CollectionForm } from "@/components/admin/CollectionForm";
import { PageHeader, Card, CardBody, CardHeader, Skeleton } from "@/components/ui/misc";
import { Input } from "@/components/ui/field";

function useDebounced<T>(value: T, ms = 350): T {
  const [v, setV] = React.useState(value);
  React.useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

function AssignPanel({ collectionId, slug }: { collectionId: string; slug: string }) {
  const qc = useQueryClient();
  const [search, setSearch] = React.useState("");
  const q = useDebounced(search);

  // Current members (first 60) to know which results are checked.
  const membersQuery = useQuery({
    queryKey: ["admin", "collection-members", slug],
    queryFn: () => adminApi.products.list({ collection: slug, pageSize: "60" }),
  });
  const memberIds = new Set((membersQuery.data?.items ?? []).map((p) => p.id));

  const searchQuery = useQuery({
    queryKey: ["admin", "product-search", q],
    queryFn: () => adminApi.products.list({ q: q || undefined, pageSize: "20" }),
    placeholderData: keepPreviousData,
  });

  const toggle = useMutation({
    mutationFn: ({ id, member }: { id: string; member: boolean }) =>
      adminApi.collections.assignProducts(collectionId, [id], member ? "remove" : "add"),
    onSuccess: (_r, vars) => {
      toast.success(vars.member ? "Removed from collection" : "Added to collection");
      qc.invalidateQueries({ queryKey: ["admin", "collection-members", slug] });
      qc.invalidateQueries({ queryKey: ["admin", "collections"] });
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Failed"),
  });

  return (
    <Card>
      <CardHeader>
        <h2 className="font-semibold">Products in this collection</h2>
        <p className="mt-1 text-sm text-neutral-500">
          {membersQuery.data?.total ?? 0} assigned. Search and toggle membership.
        </p>
      </CardHeader>
      <CardBody>
        <Input
          placeholder="Search products…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="mb-3"
        />
        {searchQuery.isLoading ? (
          <Skeleton className="h-40 w-full" />
        ) : (
          <div className="max-h-96 space-y-1 overflow-y-auto">
            {(searchQuery.data?.items ?? []).map((p) => {
              const member = memberIds.has(p.id);
              return (
                <label
                  key={p.id}
                  className="flex cursor-pointer items-center gap-3 rounded-md border border-neutral-100 px-3 py-2 text-sm hover:bg-neutral-50"
                >
                  <input
                    type="checkbox"
                    checked={member}
                    disabled={toggle.isPending}
                    onChange={() => toggle.mutate({ id: p.id, member })}
                  />
                  <span className="flex-1">{p.title}</span>
                  <span className="text-xs text-neutral-400">{p.brand?.name}</span>
                </label>
              );
            })}
            {searchQuery.data && searchQuery.data.items.length === 0 && (
              <p className="py-6 text-center text-sm text-neutral-500">No products match.</p>
            )}
          </div>
        )}
      </CardBody>
    </Card>
  );
}

export default function EditCollectionPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params.id;

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["admin", "collection", id],
    queryFn: () => adminApi.collections.get(id),
  });

  return (
    <div>
      <PageHeader title="Edit collection" description={data?.collection.title} />
      {isLoading ? (
        <Skeleton className="h-96 w-full" />
      ) : isError ? (
        <p className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
          {error instanceof ApiError ? error.message : "Failed to load collection"}
        </p>
      ) : data ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <h2 className="font-semibold">Details</h2>
            </CardHeader>
            <CardBody>
              <CollectionForm
                initial={data.collection}
                onSaved={() => router.push("/admin/collections")}
                onCancel={() => router.push("/admin/collections")}
              />
            </CardBody>
          </Card>
          <AssignPanel collectionId={data.collection.id} slug={data.collection.slug} />
        </div>
      ) : null}
    </div>
  );
}
