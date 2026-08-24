"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { cn } from "@/components/ui/cn";
import type { Banner as PublicBanner } from "./lib/types";

const AUTOPLAY_MS = 6000;

/**
 * Hero banner carousel. Autoplays, pauses on hover/focus, supports prev/next +
 * dot controls and keyboard arrows. A fixed aspect-ratio wrapper reserves space
 * so there is no layout shift; the first slide is priority-loaded (LCP).
 *
 * The banner type comes from the client-safe storefront types (no `/server`
 * import), so nothing server-side is pulled into the browser bundle.
 */
export function HeroSlider({ banners }: { banners: PublicBanner[] }) {
  const [index, setIndex] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const count = banners.length;

  const go = React.useCallback((n: number) => setIndex((i) => (n + count) % count), [count]);

  React.useEffect(() => {
    if (paused || count < 2) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % count), AUTOPLAY_MS);
    return () => clearInterval(id);
  }, [paused, count]);

  if (count === 0) return null;

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Promotions"
      className="relative overflow-hidden rounded-card bg-bg-offwhite-alt"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go(index - 1);
        if (e.key === "ArrowRight") go(index + 1);
      }}
    >
      {/* Aspect-ratio box reserves layout space (no CLS). */}
      <div className="relative aspect-[16/7] w-full sm:aspect-[21/8]">
        {banners.map((b, i) => {
          const active = i === index;
          const img = (
            <Image
              src={b.imageUrl}
              alt={b.alt ?? "Promotional banner"}
              fill
              priority={i === 0}
              sizes="(max-width: 1280px) 100vw, 1280px"
              className="object-cover"
            />
          );
          return (
            <div
              key={b.id}
              aria-hidden={!active}
              className={cn(
                "absolute inset-0 transition-opacity duration-500",
                active ? "opacity-100" : "pointer-events-none opacity-0"
              )}
            >
              {b.linkUrl ? (
                <Link href={b.linkUrl} tabIndex={active ? 0 : -1} aria-label={b.alt ?? "View promotion"}>
                  {img}
                </Link>
              ) : (
                img
              )}
            </div>
          );
        })}
      </div>

      {count > 1 && (
        <>
          <button
            type="button"
            onClick={() => go(index - 1)}
            aria-label="Previous slide"
            className="absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-surface/85 text-text-primary shadow-sm hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            ‹
          </button>
          <button
            type="button"
            onClick={() => go(index + 1)}
            aria-label="Next slide"
            className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-surface/85 text-text-primary shadow-sm hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            ›
          </button>
          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2">
            {banners.map((b, i) => (
              <button
                key={b.id}
                type="button"
                onClick={() => go(i)}
                aria-label={`Go to slide ${i + 1}`}
                aria-current={i === index}
                className={cn(
                  "h-2 rounded-full transition-all",
                  i === index ? "w-6 bg-text-primary" : "w-2 bg-text-primary/40 hover:bg-text-primary/60"
                )}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
