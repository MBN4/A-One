"use client";

import * as React from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { adminApi, ApiError } from "./lib/adminApi";
import { SingleImageUpload } from "./SingleImageUpload";
import { Button } from "@/components/ui/button";
import { FormField, Input, Select, Textarea } from "@/components/ui/field";
import type { AdminCollection, CollectionType } from "./lib/types";

export function CollectionForm({
  initial,
  onSaved,
  onCancel,
}: {
  initial?: AdminCollection;
  onSaved: (c: AdminCollection) => void;
  onCancel?: () => void;
}) {
  const qc = useQueryClient();
  const [title, setTitle] = React.useState(initial?.title ?? "");
  const [slug, setSlug] = React.useState(initial?.slug ?? "");
  const [type, setType] = React.useState<CollectionType>(initial?.type ?? "CATEGORY");
  const [imageUrl, setImageUrl] = React.useState<string | null>(initial?.imageUrl ?? null);
  const [description, setDescription] = React.useState(initial?.description ?? "");
  const [metaTitle, setMetaTitle] = React.useState(initial?.metaTitle ?? "");
  const [metaDescription, setMetaDescription] = React.useState(initial?.metaDescription ?? "");
  const [error, setError] = React.useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      initial ? adminApi.collections.update(initial.id, body) : adminApi.collections.create(body),
    onSuccess: (res) => {
      toast.success(initial ? "Collection saved" : "Collection created");
      qc.invalidateQueries({ queryKey: ["admin", "collections"] });
      onSaved(res.collection);
    },
    onError: (e) => {
      setError(e instanceof ApiError ? e.message : "Save failed");
      toast.error(e instanceof ApiError ? e.message : "Save failed");
    },
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError("Title is required");
      return;
    }
    mutation.mutate({
      title: title.trim(),
      slug: slug.trim() || undefined,
      type,
      imageUrl: imageUrl || undefined,
      description: description || undefined,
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
      <FormField label="Type">
        <Select value={type} onChange={(e) => setType(e.target.value as CollectionType)}>
          <option value="CATEGORY">Category</option>
          <option value="BRAND">Brand</option>
          <option value="CUSTOM">Custom</option>
        </Select>
      </FormField>
      <FormField label="Image">
        <SingleImageUpload value={imageUrl} onChange={setImageUrl} folder="skinstore/collections" />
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
