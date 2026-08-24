"use client";

import * as React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { adminApi, ApiError } from "@/components/admin/lib/adminApi";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { SingleImageUpload } from "@/components/admin/SingleImageUpload";
import { PageHeader } from "@/components/ui/misc";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FormField, Input, Textarea } from "@/components/ui/field";
import type { AdminBrand } from "@/components/admin/lib/types";

function BrandForm({ initial, onDone }: { initial?: AdminBrand; onDone: () => void }) {
  const qc = useQueryClient();
  const [name, setName] = React.useState(initial?.name ?? "");
  const [slug, setSlug] = React.useState(initial?.slug ?? "");
  const [logoUrl, setLogoUrl] = React.useState<string | null>(initial?.logoUrl ?? null);
  const [description, setDescription] = React.useState(initial?.description ?? "");
  const [metaTitle, setMetaTitle] = React.useState(initial?.metaTitle ?? "");
  const [metaDescription, setMetaDescription] = React.useState(initial?.metaDescription ?? "");
  const [error, setError] = React.useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      initial ? adminApi.brands.update(initial.id, body) : adminApi.brands.create(body),
    onSuccess: () => {
      toast.success(initial ? "Brand saved" : "Brand created");
      qc.invalidateQueries({ queryKey: ["admin", "brands"] });
      onDone();
    },
    onError: (e) => {
      setError(e instanceof ApiError ? e.message : "Save failed");
      toast.error(e instanceof ApiError ? e.message : "Save failed");
    },
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim()) return setError("Name is required");
    mutation.mutate({
      name: name.trim(),
      slug: slug.trim() || undefined,
      logoUrl: logoUrl || undefined,
      description: description || undefined,
      metaTitle: metaTitle || undefined,
      metaDescription: metaDescription || undefined,
    });
  }

  return (
    <form onSubmit={submit}>
      <FormField label="Name">
        <Input value={name} onChange={(e) => setName(e.target.value)} />
      </FormField>
      <FormField label="Slug (optional)">
        <Input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="auto-generated" />
      </FormField>
      <FormField label="Logo">
        <SingleImageUpload value={logoUrl} onChange={setLogoUrl} folder="skinstore/brands" />
      </FormField>
      <FormField label="Description">
        <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
      </FormField>
      <FormField label="Meta title">
        <Input value={metaTitle} onChange={(e) => setMetaTitle(e.target.value)} />
      </FormField>
      <FormField label="Meta description">
        <Textarea value={metaDescription} onChange={(e) => setMetaDescription(e.target.value)} rows={2} />
      </FormField>
      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onDone} disabled={mutation.isPending}>
          Cancel
        </Button>
        <Button type="submit" loading={mutation.isPending}>
          {initial ? "Save" : "Create"}
        </Button>
      </div>
    </form>
  );
}

export default function BrandsPage() {
  const qc = useQueryClient();
  const [editing, setEditing] = React.useState<AdminBrand | null>(null);
  const [creating, setCreating] = React.useState(false);
  const [toDelete, setToDelete] = React.useState<AdminBrand | null>(null);

  const { data, isLoading } = useQuery({ queryKey: ["admin", "brands"], queryFn: adminApi.brands.list });

  const del = useMutation({
    mutationFn: (id: string) => adminApi.brands.remove(id),
    onSuccess: () => {
      toast.success("Brand deleted");
      setToDelete(null);
      qc.invalidateQueries({ queryKey: ["admin", "brands"] });
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Delete failed"),
  });

  const columns: Column<AdminBrand>[] = [
    { key: "name", header: "Name", render: (b) => <span className="font-medium">{b.name}</span> },
    { key: "slug", header: "Slug", render: (b) => <span className="font-mono text-xs">{b.slug}</span> },
    { key: "count", header: "Products", render: (b) => b._count?.products ?? 0 },
    {
      key: "actions",
      header: "",
      className: "text-right",
      render: (b) => (
        <div className="flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={() => setEditing(b)}>
            Edit
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setToDelete(b)}>
            Delete
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Brands"
        description="Product brands"
        actions={<Button onClick={() => setCreating(true)}>New brand</Button>}
      />

      <DataTable
        columns={columns}
        rows={data?.brands ?? []}
        loading={isLoading}
        rowKey={(b) => b.id}
        emptyTitle="No brands yet"
      />

      <Dialog open={creating} onClose={() => setCreating(false)} title="New brand">
        <BrandForm onDone={() => setCreating(false)} />
      </Dialog>
      <Dialog open={!!editing} onClose={() => setEditing(null)} title="Edit brand">
        {editing && <BrandForm initial={editing} onDone={() => setEditing(null)} />}
      </Dialog>

      <ConfirmDialog
        open={!!toDelete}
        message={`Delete brand "${toDelete?.name}"?`}
        loading={del.isPending}
        onConfirm={() => toDelete && del.mutate(toDelete.id)}
        onClose={() => setToDelete(null)}
      />
    </div>
  );
}
