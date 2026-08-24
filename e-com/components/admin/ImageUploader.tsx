"use client";

import * as React from "react";
import Image from "next/image";
import { toast } from "sonner";
import { adminApi, ApiError } from "./lib/adminApi";
import { cn } from "@/components/ui/cn";

export interface UploaderImage {
  url: string;
  alt?: string | null;
  id?: string; // present for already-saved images
}

/**
 * Multi-file image uploader with drag-and-drop upload, thumbnail preview,
 * drag-to-reorder, and delete. Order is the array order — persisted by the
 * parent form on save (the product update replaces images in this order).
 */
export function ImageUploader({
  value,
  onChange,
  folder = "skinstore/products",
}: {
  value: UploaderImage[];
  onChange: (imgs: UploaderImage[]) => void;
  folder?: string;
}) {
  const [uploading, setUploading] = React.useState(false);
  const [dragOver, setDragOver] = React.useState(false);
  const dragIndex = React.useRef<number | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading(true);
    const added: UploaderImage[] = [];
    for (const file of Array.from(files)) {
      try {
        const res = await adminApi.upload(file, folder);
        added.push({ url: res.url });
      } catch (err) {
        toast.error(
          `${file.name}: ${err instanceof ApiError ? err.message : "upload failed"}`
        );
      }
    }
    if (added.length) {
      onChange([...value, ...added]);
      toast.success(`${added.length} image${added.length > 1 ? "s" : ""} uploaded`);
    }
    setUploading(false);
    if (inputRef.current) inputRef.current.value = "";
  }

  function removeAt(i: number) {
    onChange(value.filter((_, idx) => idx !== i));
  }

  function onDrop(i: number) {
    const from = dragIndex.current;
    dragIndex.current = null;
    if (from === null || from === i) return;
    const next = [...value];
    const [moved] = next.splice(from, 1);
    next.splice(i, 0, moved);
    onChange(next);
  }

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          // Only handle OS file drops here (reorder uses per-thumb handlers).
          if (e.dataTransfer.files?.length) handleFiles(e.dataTransfer.files);
        }}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-4 py-8 text-center transition-colors",
          dragOver ? "border-neutral-500 bg-neutral-50" : "border-neutral-300"
        )}
        onClick={() => inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        <p className="text-sm text-neutral-600">
          {uploading ? "Uploading…" : "Drag & drop images, or click to browse"}
        </p>
        <p className="mt-1 text-xs text-neutral-400">JPEG, PNG or WebP · up to 5MB each</p>
      </div>

      {value.length > 0 && (
        <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
          {value.map((img, i) => (
            <div
              key={img.url + i}
              draggable
              onDragStart={() => (dragIndex.current = i)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => onDrop(i)}
              className="group relative aspect-square overflow-hidden rounded-md border border-neutral-200 bg-neutral-50"
              title="Drag to reorder"
            >
              <Image src={img.url} alt={img.alt ?? ""} fill className="object-cover" unoptimized />
              {i === 0 && (
                <span className="absolute left-1 top-1 rounded bg-neutral-900/80 px-1.5 py-0.5 text-[10px] font-medium text-white">
                  Primary
                </span>
              )}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  removeAt(i);
                }}
                className="absolute right-1 top-1 rounded-full bg-red-600 px-1.5 text-xs font-bold text-white opacity-0 transition-opacity group-hover:opacity-100"
                aria-label="Remove image"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}
      {value.length > 0 && (
        <p className="mt-2 text-xs text-neutral-500">
          Drag thumbnails to reorder. The first image is the primary/cover image.
        </p>
      )}
    </div>
  );
}
