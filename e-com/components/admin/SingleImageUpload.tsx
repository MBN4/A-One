"use client";

import * as React from "react";
import Image from "next/image";
import { toast } from "sonner";
import { adminApi, ApiError } from "./lib/adminApi";
import { Button } from "@/components/ui/button";

/** Upload/replace a single image URL (logo, banner, collection cover). */
export function SingleImageUpload({
  value,
  onChange,
  folder = "skinstore/misc",
}: {
  value: string | null;
  onChange: (url: string | null) => void;
  folder?: string;
}) {
  const [uploading, setUploading] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  async function handle(file: File | null) {
    if (!file) return;
    setUploading(true);
    try {
      const res = await adminApi.upload(file, folder);
      onChange(res.url);
      toast.success("Image uploaded");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="flex items-center gap-3">
      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-md border border-neutral-200 bg-neutral-50">
        {value ? (
          <Image src={value} alt="" width={64} height={64} className="h-16 w-16 object-cover" unoptimized />
        ) : (
          <div className="flex h-full items-center justify-center text-[10px] text-neutral-400">
            none
          </div>
        )}
      </div>
      <div className="flex gap-2">
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => handle(e.target.files?.[0] ?? null)}
        />
        <Button type="button" variant="outline" size="sm" loading={uploading} onClick={() => inputRef.current?.click()}>
          {value ? "Replace" : "Upload"}
        </Button>
        {value && (
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)}>
            Remove
          </Button>
        )}
      </div>
    </div>
  );
}
