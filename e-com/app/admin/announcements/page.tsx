"use client";

import * as React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { adminApi, ApiError } from "@/components/admin/lib/adminApi";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { PageHeader, Card, CardBody, Switch, EmptyState, Skeleton } from "@/components/ui/misc";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FormField, Input } from "@/components/ui/field";
import type { Announcement } from "@/components/admin/lib/types";

function AnnouncementForm({ initial, onDone }: { initial?: Announcement; onDone: () => void }) {
  const qc = useQueryClient();
  const [text, setText] = React.useState(initial?.text ?? "");
  const [position, setPosition] = React.useState(String(initial?.position ?? 0));
  const [error, setError] = React.useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      initial ? adminApi.announcements.update(initial.id, body) : adminApi.announcements.create(body),
    onSuccess: () => {
      toast.success(initial ? "Announcement saved" : "Announcement created");
      qc.invalidateQueries({ queryKey: ["admin", "announcements"] });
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
    if (!text.trim()) return setError("Text is required");
    mutation.mutate({ text: text.trim(), position: Number(position) || 0 });
  }

  return (
    <form onSubmit={submit}>
      <FormField label="Text" hint="Keep it short — shown in the top announcement bar.">
        <Input value={text} onChange={(e) => setText(e.target.value)} maxLength={300} />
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

export default function AnnouncementsPage() {
  const qc = useQueryClient();
  const [creating, setCreating] = React.useState(false);
  const [editing, setEditing] = React.useState<Announcement | null>(null);
  const [toDelete, setToDelete] = React.useState<Announcement | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "announcements"],
    queryFn: adminApi.announcements.list,
  });

  const patch = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      adminApi.announcements.update(id, { active }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "announcements"] }),
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Update failed"),
  });

  const del = useMutation({
    mutationFn: (id: string) => adminApi.announcements.remove(id),
    onSuccess: () => {
      toast.success("Announcement deleted");
      setToDelete(null);
      qc.invalidateQueries({ queryKey: ["admin", "announcements"] });
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Delete failed"),
  });

  const list = data?.announcements ?? [];

  return (
    <div>
      <PageHeader
        title="Announcements"
        description="Top bar messages"
        actions={<Button onClick={() => setCreating(true)}>New announcement</Button>}
      />

      <div className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-800">
        Tip: keep this to 1–2 active messages so the announcement bar stays readable.
      </div>

      {isLoading ? (
        <Skeleton className="h-32 w-full" />
      ) : list.length === 0 ? (
        <EmptyState title="No announcements" hint="Add a message for the top bar." />
      ) : (
        <div className="space-y-2">
          {list.map((a) => (
            <Card key={a.id}>
              <CardBody className="flex flex-wrap items-center gap-4">
                <p className="min-w-0 flex-1 truncate text-sm text-neutral-800">{a.text}</p>
                <span className="text-xs text-neutral-400">Position {a.position}</span>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-neutral-500">Active</span>
                  <Switch
                    checked={a.active}
                    disabled={patch.isPending}
                    onChange={(v) => patch.mutate({ id: a.id, active: v })}
                  />
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => setEditing(a)}>
                    Edit
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setToDelete(a)}>
                    Delete
                  </Button>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={creating} onClose={() => setCreating(false)} title="New announcement">
        <AnnouncementForm onDone={() => setCreating(false)} />
      </Dialog>
      <Dialog open={!!editing} onClose={() => setEditing(null)} title="Edit announcement">
        {editing && <AnnouncementForm initial={editing} onDone={() => setEditing(null)} />}
      </Dialog>
      <ConfirmDialog
        open={!!toDelete}
        message="Delete this announcement?"
        loading={del.isPending}
        onConfirm={() => toDelete && del.mutate(toDelete.id)}
        onClose={() => setToDelete(null)}
      />
    </div>
  );
}
