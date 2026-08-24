"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { adminApi, ApiError } from "./lib/adminApi";
import { paisaToRupees, rupeesToPaisa } from "./lib/format";
import { ImageUploader, type UploaderImage } from "./ImageUploader";
import { Card, CardBody, CardHeader } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { FormField, Input, Select, Textarea, Label } from "@/components/ui/field";
import type { AdminProductDetail, ProductStatus } from "./lib/types";

/** Client-side slug preview (mirrors server slugify). */
function slugify(s: string) {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

interface FormState {
  title: string;
  slug: string;
  brandId: string;
  price: string; // rupees
  compareAtPrice: string; // rupees
  sku: string;
  status: ProductStatus;
  description: string;
  metaTitle: string;
  metaDescription: string;
}

export function ProductForm({
  mode,
  initial,
}: {
  mode: "create" | "edit";
  initial?: AdminProductDetail;
}) {
  const router = useRouter();
  const qc = useQueryClient();

  const { data: brandsData } = useQuery({ queryKey: ["admin", "brands"], queryFn: adminApi.brands.list });
  const { data: collectionsData } = useQuery({
    queryKey: ["admin", "collections"],
    queryFn: adminApi.collections.list,
  });

  const [form, setForm] = React.useState<FormState>({
    title: initial?.title ?? "",
    slug: initial?.slug ?? "",
    brandId: initial?.brandId ?? "",
    price: initial ? String(paisaToRupees(initial.price)) : "",
    compareAtPrice:
      initial?.compareAtPrice != null ? String(paisaToRupees(initial.compareAtPrice)) : "",
    sku: initial?.sku ?? "",
    status: initial?.status ?? "ACTIVE",
    description: initial?.description ?? "",
    metaTitle: initial?.metaTitle ?? "",
    metaDescription: initial?.metaDescription ?? "",
  });
  const [images, setImages] = React.useState<UploaderImage[]>(
    initial?.images.map((i) => ({ url: i.url, alt: i.alt, id: i.id })) ?? []
  );
  const [collectionIds, setCollectionIds] = React.useState<string[]>(
    initial?.collections.map((c) => c.collectionId) ?? []
  );
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [slugEdited, setSlugEdited] = React.useState(mode === "edit");

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const slugPreview = slugEdited && form.slug ? form.slug : slugify(form.title) || "—";

  function validate(): boolean {
    const e: Record<string, string> = {};
    if (!form.title.trim()) e.title = "Title is required";
    const price = Number(form.price);
    if (form.price === "" || Number.isNaN(price) || price < 0) e.price = "Enter a valid price";
    if (form.compareAtPrice !== "") {
      const cmp = Number(form.compareAtPrice);
      if (Number.isNaN(cmp) || cmp < 0) e.compareAtPrice = "Enter a valid amount";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  const mutation = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      mode === "create"
        ? adminApi.products.create(body)
        : adminApi.products.update(initial!.id, body),
    onSuccess: () => {
      toast.success(mode === "create" ? "Product created" : "Product saved");
      qc.invalidateQueries({ queryKey: ["admin", "products"] });
      router.push("/admin/products");
    },
    onError: (err) => {
      if (err instanceof ApiError && err.fields) {
        setErrors(Object.fromEntries(Object.entries(err.fields).map(([k, v]) => [k, v[0]])));
      }
      toast.error(err instanceof ApiError ? err.message : "Save failed");
    },
  });

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) {
      toast.error("Please fix the highlighted fields");
      return;
    }
    const body: Record<string, unknown> = {
      title: form.title.trim(),
      price: rupeesToPaisa(form.price),
      status: form.status,
      brandId: form.brandId || undefined,
      sku: form.sku.trim() || undefined,
      description: form.description || undefined,
      metaTitle: form.metaTitle || undefined,
      metaDescription: form.metaDescription || undefined,
      compareAtPrice: form.compareAtPrice !== "" ? rupeesToPaisa(form.compareAtPrice) : undefined,
      images: images.map((img, i) => ({ url: img.url, alt: img.alt ?? undefined, position: i })),
      collectionIds,
    };
    if (slugEdited && form.slug.trim()) body.slug = form.slug.trim();
    mutation.mutate(body);
  }

  const grouped = {
    CATEGORY: collectionsData?.collections.filter((c) => c.type === "CATEGORY") ?? [],
    BRAND: collectionsData?.collections.filter((c) => c.type === "BRAND") ?? [],
    CUSTOM: collectionsData?.collections.filter((c) => c.type === "CUSTOM") ?? [],
  };

  return (
    <form onSubmit={onSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <Card>
          <CardHeader>
            <h2 className="font-semibold">Details</h2>
          </CardHeader>
          <CardBody>
            <FormField label="Title" error={errors.title} htmlFor="title">
              <Input id="title" value={form.title} onChange={(e) => set("title", e.target.value)} />
              <p className="mt-1 text-xs text-neutral-500">
                Slug: <span className="font-mono">{slugPreview}</span>
              </p>
            </FormField>
            <FormField label="Slug (optional — auto from title)" htmlFor="slug">
              <Input
                id="slug"
                value={form.slug}
                onChange={(e) => {
                  setSlugEdited(true);
                  set("slug", e.target.value);
                }}
                placeholder="auto-generated"
              />
            </FormField>
            <FormField label="Description" hint="Basic HTML allowed; sanitized on save.">
              <Textarea
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
                rows={6}
              />
            </FormField>
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="font-semibold">Images</h2>
          </CardHeader>
          <CardBody>
            <ImageUploader value={images} onChange={setImages} />
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="font-semibold">SEO</h2>
          </CardHeader>
          <CardBody>
            <FormField label="Meta title">
              <Input value={form.metaTitle} onChange={(e) => set("metaTitle", e.target.value)} />
            </FormField>
            <FormField label="Meta description">
              <Textarea
                value={form.metaDescription}
                onChange={(e) => set("metaDescription", e.target.value)}
                rows={3}
              />
            </FormField>
          </CardBody>
        </Card>
      </div>

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <h2 className="font-semibold">Pricing & status</h2>
          </CardHeader>
          <CardBody>
            <FormField label="Price (PKR)" error={errors.price}>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={form.price}
                onChange={(e) => set("price", e.target.value)}
              />
            </FormField>
            <FormField label="Compare-at price (PKR)" error={errors.compareAtPrice} hint="Optional; shown as a strikethrough.">
              <Input
                type="number"
                min="0"
                step="0.01"
                value={form.compareAtPrice}
                onChange={(e) => set("compareAtPrice", e.target.value)}
              />
            </FormField>
            <FormField label="SKU">
              <Input value={form.sku} onChange={(e) => set("sku", e.target.value)} />
            </FormField>
            <FormField label="Status">
              <Select value={form.status} onChange={(e) => set("status", e.target.value as ProductStatus)}>
                <option value="ACTIVE">Active</option>
                <option value="DRAFT">Draft</option>
                <option value="SOLD_OUT">Sold out</option>
              </Select>
            </FormField>
            <FormField label="Brand">
              <Select value={form.brandId} onChange={(e) => set("brandId", e.target.value)}>
                <option value="">— None —</option>
                {brandsData?.brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </Select>
            </FormField>
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="font-semibold">Collections</h2>
          </CardHeader>
          <CardBody className="max-h-72 overflow-y-auto">
            {(["CATEGORY", "BRAND", "CUSTOM"] as const).map((type) =>
              grouped[type].length ? (
                <div key={type} className="mb-3">
                  <Label className="text-xs uppercase text-neutral-400">{type}</Label>
                  <div className="space-y-1">
                    {grouped[type].map((c) => {
                      const checked = collectionIds.includes(c.id);
                      return (
                        <label key={c.id} className="flex cursor-pointer items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setCollectionIds((ids) =>
                                checked ? ids.filter((x) => x !== c.id) : [...ids, c.id]
                              )
                            }
                          />
                          {c.title}
                        </label>
                      );
                    })}
                  </div>
                </div>
              ) : null
            )}
          </CardBody>
        </Card>

        <div className="flex gap-2">
          <Button type="submit" className="flex-1" loading={mutation.isPending}>
            {mode === "create" ? "Create product" : "Save changes"}
          </Button>
          <Button type="button" variant="outline" onClick={() => router.push("/admin/products")}>
            Cancel
          </Button>
        </div>
      </div>
    </form>
  );
}
