"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { adminApi, ApiError } from "@/components/admin/lib/adminApi";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { CollectionForm } from "@/components/admin/CollectionForm";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { PageHeader, Badge } from "@/components/ui/misc";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { AdminCollection } from "@/components/admin/lib/types";

export default function CollectionsPage() {
  const qc = useQueryClient();
  const [creating, setCreating] = React.useState(false);
  const [toDelete, setToDelete] = React.useState<AdminCollection | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "collections"],
    queryFn: adminApi.collections.list,
  });

  const del = useMutation({
    mutationFn: (id: string) => adminApi.collections.remove(id),
    onSuccess: () => {
      toast.success("Collection deleted");
      setToDelete(null);
      qc.invalidateQueries({ queryKey: ["admin", "collections"] });
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Delete failed"),
  });

  const columns: Column<AdminCollection>[] = [
    {
      key: "title",
      header: "Title",
      render: (c) => (
        <Link href={`/admin/collections/${c.id}`} className="font-medium text-neutral-900 hover:underline">
          {c.title}
        </Link>
      ),
    },
    { key: "type", header: "Type", render: (c) => <Badge>{c.type}</Badge> },
    { key: "slug", header: "Slug", render: (c) => <span className="font-mono text-xs">{c.slug}</span> },
    { key: "count", header: "Products", render: (c) => c._count?.products ?? 0 },
    {
      key: "actions",
      header: "",
      className: "text-right",
      render: (c) => (
        <div className="flex justify-end gap-2">
          <Link href={`/admin/collections/${c.id}`}>
            <Button variant="outline" size="sm">
              Edit
            </Button>
          </Link>
          <Button variant="ghost" size="sm" onClick={() => setToDelete(c)}>
            Delete
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Collections"
        description="Categories, brand collections and custom groupings"
        actions={<Button onClick={() => setCreating(true)}>New collection</Button>}
      />

      <DataTable
        columns={columns}
        rows={data?.collections ?? []}
        loading={isLoading}
        rowKey={(c) => c.id}
        emptyTitle="No collections yet"
      />

      <Dialog open={creating} onClose={() => setCreating(false)} title="New collection">
        <CollectionForm onSaved={() => setCreating(false)} onCancel={() => setCreating(false)} />
      </Dialog>

      <ConfirmDialog
        open={!!toDelete}
        message={`Delete collection "${toDelete?.title}"? Products stay, but lose this grouping.`}
        loading={del.isPending}
        onConfirm={() => toDelete && del.mutate(toDelete.id)}
        onClose={() => setToDelete(null)}
      />
    </div>
  );
}
