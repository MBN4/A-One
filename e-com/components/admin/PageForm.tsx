"use client";

import * as React from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { adminApi, ApiError } from "./lib/adminApi";
import { Button } from "@/components/ui/button";
import { FormField, Input, Textarea } from "@/components/ui/field";
import type { PageDetail } from "./lib/types";

export function PageForm({
  initial,
  onSaved,
  onCancel,
}: {
  initial?: PageDetail;
  onSaved: () => void;
  onCancel?: () => void;
}) {
  const qc = useQueryClient();
  const [title, setTitle] = React.useState(initial?.title ?? "");
  const [slug, setSlug] = React.useState(initial?.slug ?? "");
  const [body, setBody] = React.useState(initial?.body ?? "");
  const [metaTitle, setMetaTitle] = React.useState(initial?.metaTitle ?? "");
  const [metaDescription, setMetaDescription] = React.useState(initial?.metaDescription ?? "");
  const [error, setError] = React.useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      initial ? adminApi.pages.update(initial.id, payload) : adminApi.pages.create(payload),
    onSuccess: () => {
      toast.success(initial ? "Page saved" : "Page created");
      qc.invalidateQueries({ queryKey: ["admin", "pages"] });
      if (initial) qc.invalidateQueries({ queryKey: ["admin", "page", initial.id] });
      onSaved();
    },
    onError: (e) => {
      setError(e instanceof ApiError ? e.message : "Save failed");
      toast.error(e instanceof ApiError ? e.message : "Save failed");
    },
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!title.trim()) return setError("Title is required");
    mutation.mutate({
      title: title.trim(),
      slug: slug.trim() || undefined,
      body,
      metaTitle: metaTitle || undefined,
      metaDescription: metaDescription || undefined,
    });
  }

  return (
    <form onSubmit={submit}>
      <FormField label="Title">
        <Input value={title} onChange={(e) => setTitle(e.target.value)} />
      </FormField>
      <FormField label="Slug (optional)">
        <Input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="auto-generated" />
      </FormField>
      <FormField label="Body" hint="HTML allowed; sanitized on save (scripts removed).">
        <Textarea value={body} onChange={(e) => setBody(e.target.value)} rows={12} className="font-mono text-xs" />
      </FormField>
      <FormField label="Meta title">
        <Input value={metaTitle} onChange={(e) => setMetaTitle(e.target.value)} />
      </FormField>
      <FormField label="Meta description">
        <Textarea value={metaDescription} onChange={(e) => setMetaDescription(e.target.value)} rows={2} />
      </FormField>
      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} disabled={mutation.isPending}>
            Cancel
          </Button>
        )}
        <Button type="submit" loading={mutation.isPending}>
          {initial ? "Save" : "Create"}
        </Button>
      </div>
    </form>
  );
}
