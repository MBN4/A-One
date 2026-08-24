"use client";

import * as React from "react";
import Link from "next/link";
import { cn } from "@/components/ui/cn";
import { Container } from "./ui/Container";
import { ChevronDown, CloseIcon } from "./ui/icons";
import { useStore } from "./StoreProvider";
import type { Brand, Collection } from "./lib/types";

/** Alphabetical brand buckets for the Brands dropdown. */
const BUCKETS: { label: string; test: (initial: string) => boolean }[] = [
  { label: "A–C", test: (c) => c >= "A" && c <= "C" },
  { label: "D–H", test: (c) => c >= "D" && c <= "H" },
  { label: "I–L", test: (c) => c >= "I" && c <= "L" },
  { label: "M–Q", test: (c) => c >= "M" && c <= "Q" },
  { label: "R–Z", test: (c) => c >= "R" && c <= "Z" },
];

function brandInitial(name: string): string {
  const c = name.trim().charAt(0).toUpperCase();
  return c >= "A" && c <= "Z" ? c : "#";
}

function groupBrands(brands: Brand[]) {
  return BUCKETS.map((b) => ({
    label: b.label,
    brands: brands
      .filter((br) => {
        const initial = brandInitial(br.name);
        return initial === "#" ? b.label === "R–Z" : b.test(initial);
      })
      .sort((a, z) => a.name.localeCompare(z.name)),
  })).filter((g) => g.brands.length > 0);
}

/** Brand collection slug convention (seed + importer): `brand-<brandSlug>`. */
const brandHref = (b: Brand) => `/collections/brand-${b.slug}`;

export function MegaMenu() {
  const { collections, brands } = useStore();
  const categories = collections?.category ?? [];
  const custom = collections?.custom ?? [];
  const brandGroups = React.useMemo(() => groupBrands(brands ?? []), [brands]);

  return (
    <>
      {/* Desktop nav */}
      <nav
        aria-label="Primary"
        className="relative z-30 hidden border-b border-border bg-bg-offwhite/95 backdrop-blur md:block"
      >
        <Container>
          <ul className="flex items-center gap-1">
            {categories.map((c) => (
              <NavLink key={c.id} href={`/collections/${c.slug}`}>
                {c.title}
              </NavLink>
            ))}

            {brandGroups.length > 0 && (
              <BrandsDropdown groups={brandGroups} />
            )}

            {custom.map((c) => (
              <NavLink key={c.id} href={`/collections/${c.slug}`} accent>
                {c.title}
              </NavLink>
            ))}
          </ul>
        </Container>
      </nav>

      {/* Mobile drawer (opened by the header hamburger via a window event) */}
      <MobileMenu categories={categories} custom={custom} brandGroups={brandGroups} />
    </>
  );
}

function NavLink({
  href,
  children,
  accent = false,
}: {
  href: string;
  children: React.ReactNode;
  accent?: boolean;
}) {
  return (
    <li>
      <Link
        href={href}
        className={cn(
          "inline-flex h-12 items-center px-3 text-sm font-medium transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
          accent
            ? "text-accent-dark hover:text-accent"
            : "text-text-primary hover:text-accent-dark"
        )}
      >
        {children}
      </Link>
    </li>
  );
}

function BrandsDropdown({
  groups,
}: {
  groups: { label: string; brands: Brand[] }[];
}) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLLIElement>(null);
  const closeTimer = React.useRef<ReturnType<typeof setTimeout>>();

  const scheduleClose = () => {
    closeTimer.current = setTimeout(() => setOpen(false), 120);
  };
  const cancelClose = () => clearTimeout(closeTimer.current);

  React.useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <li
      ref={ref}
      className="relative"
      onMouseEnter={() => {
        cancelClose();
        setOpen(true);
      }}
      onMouseLeave={scheduleClose}
      onBlur={(e) => {
        if (!ref.current?.contains(e.relatedTarget as Node)) setOpen(false);
      }}
    >
      <button
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-12 items-center gap-1 px-3 text-sm font-medium text-text-primary hover:text-accent-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        Brands
        <ChevronDown className={cn("transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        <div
          className="absolute left-0 top-full z-40 w-[min(90vw,720px)] animate-fade-in rounded-b-card border border-border bg-surface p-6 shadow-card"
          role="menu"
          aria-label="Brands"
        >
          <div className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3 lg:grid-cols-5">
            {groups.map((g) => (
              <div key={g.label}>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-text-muted">
                  {g.label}
                </p>
                <ul className="space-y-1.5">
                  {g.brands.map((b) => (
                    <li key={b.id}>
                      <Link
                        href={brandHref(b)}
                        role="menuitem"
                        onClick={() => setOpen(false)}
                        className="text-sm text-text-primary hover:text-accent-dark focus-visible:outline-none focus-visible:text-accent-dark"
                      >
                        {b.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
    </li>
  );
}

/* --------------------------------- Mobile -------------------------------- */

function MobileMenu({
  categories,
  custom,
  brandGroups,
}: {
  categories: Collection[];
  custom: Collection[];
  brandGroups: { label: string; brands: Brand[] }[];
}) {
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    const openHandler = () => setOpen(true);
    window.addEventListener("storefront:open-menu", openHandler);
    return () => window.removeEventListener("storefront:open-menu", openHandler);
  }, []);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Menu">
      <div
        className="absolute inset-0 bg-black/40 animate-fade-in"
        onClick={() => setOpen(false)}
      />
      <nav
        aria-label="Mobile"
        className="absolute left-0 top-0 h-full w-[85%] max-w-sm animate-slide-in-left overflow-y-auto bg-surface shadow-drawer"
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-4">
          <span className="font-heading text-lg font-semibold">Menu</span>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
            className="grid h-9 w-9 place-items-center rounded-full hover:bg-black/5"
          >
            <CloseIcon />
          </button>
        </div>

        <div className="px-2 py-2">
          <MobileSection title="Categories" defaultOpen>
            {categories.map((c) => (
              <MobileLink key={c.id} href={`/collections/${c.slug}`} onClick={() => setOpen(false)}>
                {c.title}
              </MobileLink>
            ))}
            {custom.map((c) => (
              <MobileLink key={c.id} href={`/collections/${c.slug}`} onClick={() => setOpen(false)} accent>
                {c.title}
              </MobileLink>
            ))}
          </MobileSection>

          <MobileSection title="Brands">
            {brandGroups.map((g) => (
              <div key={g.label} className="mb-2">
                <p className="px-3 py-1 text-xs font-semibold uppercase tracking-wider text-text-muted">
                  {g.label}
                </p>
                {g.brands.map((b) => (
                  <MobileLink key={b.id} href={brandHref(b)} onClick={() => setOpen(false)}>
                    {b.name}
                  </MobileLink>
                ))}
              </div>
            ))}
          </MobileSection>
        </div>
      </nav>
    </div>
  );
}

function MobileSection({
  title,
  children,
  defaultOpen = false,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = React.useState(defaultOpen);
  return (
    <div className="border-b border-border last:border-b-0">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-3 py-3 text-sm font-semibold"
      >
        {title}
        <ChevronDown className={cn("transition-transform", open && "rotate-180")} />
      </button>
      {open && <div className="pb-2">{children}</div>}
    </div>
  );
}

function MobileLink({
  href,
  children,
  onClick,
  accent = false,
}: {
  href: string;
  children: React.ReactNode;
  onClick?: () => void;
  accent?: boolean;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={cn(
        "block rounded-control px-3 py-2 text-sm hover:bg-bg-offwhite-alt",
        accent ? "text-accent-dark" : "text-text-primary"
      )}
    >
      {children}
    </Link>
  );
}
