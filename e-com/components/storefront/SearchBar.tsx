"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "@/components/ui/cn";
import { SearchIcon } from "./ui/icons";
import { storefrontApi } from "./lib/api";
import { Price } from "./ui/Price";
import type { ProductCard } from "./lib/types";

const DEBOUNCE_MS = 250;
const MAX_SUGGESTIONS = 6;

/** Search input with debounced live suggestions from `/api/search`.
 *  Submitting (Enter / search button) navigates to `/search?q=`. */
export function SearchBar({
  className,
  autoFocus = false,
  onNavigate,
}: {
  className?: string;
  autoFocus?: boolean;
  onNavigate?: () => void;
}) {
  const router = useRouter();
  const [q, setQ] = React.useState("");
  const [results, setResults] = React.useState<ProductCard[]>([]);
  const [open, setOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [active, setActive] = React.useState(-1);
  const rootRef = React.useRef<HTMLDivElement>(null);

  // Debounced suggestions.
  React.useEffect(() => {
    const term = q.trim();
    if (term.length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const controller = new AbortController();
    const id = setTimeout(() => {
      storefrontApi
        .search(term, controller.signal)
        .then((r) => {
          setResults(r.items.slice(0, MAX_SUGGESTIONS));
          setOpen(true);
        })
        .catch(() => {
          /* ignore aborts / transient errors */
        })
        .finally(() => setLoading(false));
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(id);
      controller.abort();
    };
  }, [q]);

  // Close on outside click.
  React.useEffect(() => {
    function onClick(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  function submit(term: string) {
    const t = term.trim();
    if (!t) return;
    setOpen(false);
    onNavigate?.();
    router.push(`/search?q=${encodeURIComponent(t)}`);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, -1));
    } else if (e.key === "Enter") {
      if (active >= 0 && results[active]) {
        setOpen(false);
        onNavigate?.();
        router.push(`/products/${results[active].slug}`);
      } else {
        submit(q);
      }
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div ref={rootRef} className={cn("relative w-full", className)}>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          submit(q);
        }}
        className="flex items-center gap-2 rounded-control border border-border bg-surface px-3 focus-within:border-accent"
      >
        <SearchIcon className="shrink-0 text-text-muted" width={18} height={18} />
        <input
          type="search"
          value={q}
          // eslint-disable-next-line jsx-a11y/no-autofocus
          autoFocus={autoFocus}
          onChange={(e) => {
            setQ(e.target.value);
            setActive(-1);
          }}
          onFocus={() => results.length && setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder="Search products, brands…"
          aria-label="Search products"
          className="h-11 w-full bg-transparent text-sm outline-none placeholder:text-text-muted"
        />
      </form>

      {open && (results.length > 0 || loading) && (
        <div className="absolute left-0 right-0 top-full z-40 mt-2 overflow-hidden rounded-card border border-border bg-surface shadow-card">
          {loading && results.length === 0 ? (
            <p className="px-4 py-3 text-sm text-text-muted">Searching…</p>
          ) : (
            <ul role="listbox" className="max-h-96 overflow-auto py-1">
              {results.map((p, i) => (
                <li key={p.id} role="option" aria-selected={i === active}>
                  <Link
                    href={`/products/${p.slug}`}
                    onClick={() => {
                      setOpen(false);
                      onNavigate?.();
                    }}
                    onMouseEnter={() => setActive(i)}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2",
                      i === active ? "bg-bg-offwhite-alt" : "hover:bg-bg-offwhite-alt"
                    )}
                  >
                    <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded bg-bg-offwhite-alt">
                      {p.image?.url && (
                        <Image
                          src={p.image.url}
                          alt=""
                          fill
                          sizes="48px"
                          className="object-cover"
                        />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      {p.brand && (
                        <span className="block text-xs uppercase tracking-wide text-text-muted">
                          {p.brand.name}
                        </span>
                      )}
                      <span className="block truncate text-sm text-text-primary">{p.title}</span>
                      <Price price={p.price} compareAtPrice={p.compareAtPrice} size="sm" showPercent={false} />
                    </span>
                  </Link>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={() => submit(q)}
                  className="w-full px-3 py-2 text-left text-sm font-medium text-accent-dark hover:bg-bg-offwhite-alt"
                >
                  See all results for “{q.trim()}”
                </button>
              </li>
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
