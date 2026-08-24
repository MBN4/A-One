"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { adminApi, ApiError } from "@/components/admin/lib/adminApi";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { PageForm } from "@/components/admin/PageForm";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { PageHeader } from "@/components/ui/misc";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/components/admin/lib/format";
import type { PageRow } from "@/components/admin/lib/types";

export default function PagesListPage() {
  const qc = useQueryClient();
  const [creating, setCreating] = React.useState(false);
  const [toDelete, setToDelete] = React.useState<PageRow | null>(null);

  const { data, isLoading } = useQuery({ queryKey: ["admin", "pages"], queryFn: adminApi.pages.list });

  const del = useMutation({
    mutationFn: (id: string) => adminApi.pages.remove(id),
    onSuccess: () => {
      toast.success("Page deleted");
      setToDelete(null);
      qc.invalidateQueries({ queryKey: ["admin", "pages"] });
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Delete failed"),
  });

  const columns: Column<PageRow>[] = [
    {
      key: "title",
      header: "Title",
      render: (p) => (
        <Link href={`/admin/pages/${p.id}`} className="font-medium text-neutral-900 hover:underline">
          {p.title}
        </Link>
      ),
    },
    { key: "slug", header: "Slug", render: (p) => <span className="font-mono text-xs">/{p.slug}</span> },
    { key: "updated", header: "Updated", render: (p) => <span className="text-neutral-500">{formatDate(p.updatedAt)}</span> },
    {
      key: "actions",
      header: "",
      className: "text-right",
      render: (p) => (
        <div className="flex justify-end gap-2">
          <Link href={`/admin/pages/${p.id}`}>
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
        title="Pages"
        description="CMS content pages"
        actions={<Button onClick={() => setCreating(true)}>New page</Button>}
      />

      <DataTable
        columns={columns}
        rows={data?.pages ?? []}
        loading={isLoading}
        rowKey={(p) => p.id}
        emptyTitle="No pages yet"
      />

      <Dialog open={creating} onClose={() => setCreating(false)} title="New page">
        <PageForm onSaved={() => setCreating(false)} onCancel={() => setCreating(false)} />
      </Dialog>
      <ConfirmDialog
        open={!!toDelete}
        message={`Delete page "${toDelete?.title}"?`}
        loading={del.isPending}
        onConfirm={() => toDelete && del.mutate(toDelete.id)}
        onClose={() => setToDelete(null)}
      />
    </div>
  );
}
