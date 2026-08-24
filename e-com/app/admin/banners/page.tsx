"use client";

import * as React from "react";
import Image from "next/image";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { adminApi, ApiError } from "@/components/admin/lib/adminApi";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { SingleImageUpload } from "@/components/admin/SingleImageUpload";
import { PageHeader, Card, CardBody, Switch, EmptyState, Skeleton } from "@/components/ui/misc";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FormField, Input } from "@/components/ui/field";
import type { Banner } from "@/components/admin/lib/types";

function BannerForm({ initial, onDone }: { initial?: Banner; onDone: () => void }) {
  const qc = useQueryClient();
  const [imageUrl, setImageUrl] = React.useState<string | null>(initial?.imageUrl ?? null);
  const [linkUrl, setLinkUrl] = React.useState(initial?.linkUrl ?? "");
  const [alt, setAlt] = React.useState(initial?.alt ?? "");
  const [position, setPosition] = React.useState(String(initial?.position ?? 0));
  const [error, setError] = React.useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      initial ? adminApi.banners.update(initial.id, body) : adminApi.banners.create(body),
    onSuccess: () => {
      toast.success(initial ? "Banner saved" : "Banner created");
      qc.invalidateQueries({ queryKey: ["admin", "banners"] });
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
    if (!imageUrl) return setError("An image is required");
    mutation.mutate({
      imageUrl,
      linkUrl: linkUrl.trim() || undefined,
      alt: alt.trim() || undefined,
      position: Number(position) || 0,
    });
  }

  return (
    <form onSubmit={submit}>
      <FormField label="Image">
        <SingleImageUpload value={imageUrl} onChange={setImageUrl} folder="skinstore/banners" />
      </FormField>
      <FormField label="Link URL (optional)">
        <Input value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} placeholder="https://…" />
      </FormField>
      <FormField label="Alt text">
        <Input value={alt} onChange={(e) => setAlt(e.target.value)} />
      </FormField>
      <FormField label="Position">
        <Input type="number" min="0" value={position} onChange={(e) => setPosition(e.target.value)} />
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

export default function BannersPage() {
  const qc = useQueryClient();
  const [creating, setCreating] = React.useState(false);
  const [editing, setEditing] = React.useState<Banner | null>(null);
  const [toDelete, setToDelete] = React.useState<Banner | null>(null);

  const { data, isLoading } = useQuery({ queryKey: ["admin", "banners"], queryFn: adminApi.banners.list });

  const patch = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Record<string, unknown> }) =>
      adminApi.banners.update(id, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "banners"] }),
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Update failed"),
  });

  const del = useMutation({
    mutationFn: (id: string) => adminApi.banners.remove(id),
    onSuccess: () => {
      toast.success("Banner deleted");
      setToDelete(null);
      qc.invalidateQueries({ queryKey: ["admin", "banners"] });
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Delete failed"),
  });

  const banners = data?.banners ?? [];

  function move(b: Banner, dir: -1 | 1) {
    patch.mutate({ id: b.id, body: { position: Math.max(0, b.position + dir) } });
  }

  return (
    <div>
      <PageHeader
        title="Banners"
        description="Homepage hero banners"
        actions={<Button onClick={() => setCreating(true)}>New banner</Button>}
      />

      {isLoading ? (
        <Skeleton className="h-40 w-full" />
      ) : banners.length === 0 ? (
        <EmptyState title="No banners yet" hint="Add a hero banner for the homepage." />
      ) : (
        <div className="space-y-3">
          {banners.map((b) => (
            <Card key={b.id}>
              <CardBody className="flex flex-wrap items-center gap-4">
                <div className="relative h-16 w-28 overflow-hidden rounded-md border border-neutral-200 bg-neutral-50">
                  <Image src={b.imageUrl} alt={b.alt ?? ""} fill className="object-cover" unoptimized />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-neutral-700">{b.linkUrl || <span className="text-neutral-400">No link</span>}</p>
                  <p className="text-xs text-neutral-400">Position {b.position}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-neutral-500">Active</span>
                  <Switch
                    checked={b.active}
                    disabled={patch.isPending}
                    onChange={(v) => patch.mutate({ id: b.id, body: { active: v } })}
                  />
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" onClick={() => move(b, -1)} aria-label="Move up">
                    ↑
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => move(b, 1)} aria-label="Move down">
                    ↓
                  </Button>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => setEditing(b)}>
                    Edit
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setToDelete(b)}>
                    Delete
                  </Button>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={creating} onClose={() => setCreating(false)} title="New banner">
        <BannerForm onDone={() => setCreating(false)} />
      </Dialog>
      <Dialog open={!!editing} onClose={() => setEditing(null)} title="Edit banner">
        {editing && <BannerForm initial={editing} onDone={() => setEditing(null)} />}
      </Dialog>
      <ConfirmDialog
        open={!!toDelete}
        message="Delete this banner?"
        loading={del.isPending}
        onConfirm={() => toDelete && del.mutate(toDelete.id)}
        onClose={() => setToDelete(null)}
      />
    </div>
  );
}
