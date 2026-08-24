"use client";

import * as React from "react";
import Image from "next/image";
import { cn } from "@/components/ui/cn";

export interface GalleryImage {
  url: string;
  alt: string | null;
}

const PLACEHOLDER =
  "data:image/svg+xml;charset=utf-8," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='600' height='600'><rect width='100%' height='100%' fill='%23FAF8F4'/></svg>`
  );

/** Main image + thumbnail rail. Click or arrow-key a thumbnail to switch the
 *  main image. Fixed aspect-ratio boxes reserve space (no CLS). The main image
 *  is priority-loaded (product-page LCP). */
export function ProductGallery({ images, title }: { images: GalleryImage[]; title: string }) {
  const [active, setActive] = React.useState(0);
  const list = images.length ? images : [{ url: PLACEHOLDER, alt: title }];
  const current = list[active] ?? list[0];

  return (
    <div className="flex flex-col-reverse gap-3 md:flex-row">
      {list.length > 1 && (
        <ul
          className="flex gap-3 overflow-x-auto md:flex-col md:overflow-visible"
          aria-label="Product image thumbnails"
        >
          {list.map((img, i) => (
            <li key={i}>
              <button
                type="button"
                aria-label={`View image ${i + 1}`}
                aria-current={i === active}
                onClick={() => setActive(i)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown" || e.key === "ArrowRight")
                    setActive((a) => Math.min(a + 1, list.length - 1));
                  if (e.key === "ArrowUp" || e.key === "ArrowLeft")
                    setActive((a) => Math.max(a - 1, 0));
                }}
                className={cn(
                  "relative h-16 w-16 shrink-0 overflow-hidden rounded-control border bg-bg-offwhite-alt transition-colors",
                  i === active ? "border-text-primary" : "border-border hover:border-text-muted"
                )}
              >
                <Image src={img.url} alt="" fill sizes="64px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="relative aspect-square flex-1 overflow-hidden rounded-card bg-bg-offwhite-alt">
        <Image
          src={current.url}
          alt={current.alt ?? title}
          fill
          priority
          sizes="(max-width: 768px) 100vw, 600px"
          className="object-cover"
        />
      </div>
    </div>
  );
}
