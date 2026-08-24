import Link from "next/link";
import { cn } from "@/components/ui/cn";

/**
 * SEO-friendly pagination: renders real, crawlable <a href="?page=N"> links
 * (not a client-only "load more"). `makeHref` builds each page URL preserving
 * existing query params (sort/brand). Server component — no client JS.
 */
export function Pagination({
  page,
  totalPages,
  makeHref,
}: {
  page: number;
  totalPages: number;
  makeHref: (page: number) => string;
}) {
  if (totalPages <= 1) return null;

  // Compact window of page numbers around the current page.
  const pages: number[] = [];
  const from = Math.max(1, page - 2);
  const to = Math.min(totalPages, page + 2);
  for (let p = from; p <= to; p++) pages.push(p);

  const cellBase =
    "inline-flex h-10 min-w-10 items-center justify-center rounded-control border px-3 text-sm transition-colors";

  return (
    <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-1.5">
      <PageLink
        href={makeHref(page - 1)}
        disabled={page <= 1}
        className={cellBase}
        rel="prev"
        aria-label="Previous page"
      >
        ‹
      </PageLink>

      {from > 1 && (
        <>
          <PageLink href={makeHref(1)} className={cellBase}>
            1
          </PageLink>
          {from > 2 && <span className="px-1 text-text-muted">…</span>}
        </>
      )}

      {pages.map((p) => (
        <PageLink
          key={p}
          href={makeHref(p)}
          active={p === page}
          className={cellBase}
          aria-current={p === page ? "page" : undefined}
        >
          {p}
        </PageLink>
      ))}

      {to < totalPages && (
        <>
          {to < totalPages - 1 && <span className="px-1 text-text-muted">…</span>}
          <PageLink href={makeHref(totalPages)} className={cellBase}>
            {totalPages}
          </PageLink>
        </>
      )}

      <PageLink
        href={makeHref(page + 1)}
        disabled={page >= totalPages}
        className={cellBase}
        rel="next"
        aria-label="Next page"
      >
        ›
      </PageLink>
    </nav>
  );
}

function PageLink({
  href,
  children,
  active = false,
  disabled = false,
  className,
  ...rest
}: {
  href: string;
  children: React.ReactNode;
  active?: boolean;
  disabled?: boolean;
  className?: string;
} & React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  const cls = cn(
    className,
    active
      ? "border-text-primary bg-text-primary text-white"
      : "border-border bg-surface text-text-primary hover:border-text-primary",
    disabled && "pointer-events-none opacity-40"
  );
  if (disabled) {
    return (
      <span aria-disabled className={cls}>
        {children}
      </span>
    );
  }
  return (
    <Link href={href} className={cls} {...rest}>
      {children}
    </Link>
  );
}
