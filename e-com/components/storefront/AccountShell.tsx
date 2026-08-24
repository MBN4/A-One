"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useStore } from "@/components/storefront/StoreProvider";
import { useAuth } from "@/components/storefront/lib/useAuth";
import { Container } from "@/components/storefront/ui/Container";
import { cn } from "@/components/ui/cn";

const AUTH_PATHS = ["/account/login", "/account/register"];

const NAV_ITEMS = [
  { href: "/account", label: "Overview", exact: true },
  { href: "/account/orders", label: "Orders" },
  { href: "/account/addresses", label: "Addresses" },
  { href: "/account/wishlist", label: "Wishlist" },
  { href: "/account/profile", label: "Profile" },
];

export function AccountShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { authReady } = useStore();
  const { customer, logout } = useAuth();
  const [loggingOut, setLoggingOut] = React.useState(false);

  const isAuthPage = AUTH_PATHS.includes(pathname);

  // Redirect unauthenticated visitors to login.
  React.useEffect(() => {
    if (!isAuthPage && authReady && !customer) {
      router.replace(`/account/login?redirect=${encodeURIComponent(pathname)}`);
    }
  }, [isAuthPage, authReady, customer, pathname, router]);

  // Auth pages (login/register) — no sidebar, just render children.
  if (isAuthPage) return <>{children}</>;

  // While resolving auth, show a neutral skeleton.
  if (!authReady || !customer) {
    return (
      <Container className="py-10">
        <div className="h-8 w-48 animate-pulse rounded bg-black/10" />
        <div className="mt-8 h-64 animate-pulse rounded-card bg-black/5" />
      </Container>
    );
  }

  async function handleLogout() {
    setLoggingOut(true);
    await logout();
  }

  return (
    <Container className="py-8 sm:py-12">
      <div className="flex flex-col gap-8 lg:flex-row lg:gap-12">
        {/* Sidebar */}
        <aside className="shrink-0 lg:w-56">
          <div className="rounded-card border border-border bg-surface p-5">
            <p className="font-heading text-sm font-semibold text-text-primary">{customer.name}</p>
            <p className="mt-0.5 text-xs text-text-muted">{customer.email}</p>
            <nav className="mt-5 space-y-1" aria-label="Account navigation">
              {NAV_ITEMS.map(({ href, label, exact }) => {
                const active = exact ? pathname === href : pathname.startsWith(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    className={cn(
                      "block rounded-control px-3 py-2 text-sm transition-colors",
                      active
                        ? "bg-button-dark text-white"
                        : "text-text-primary hover:bg-black/5"
                    )}
                  >
                    {label}
                  </Link>
                );
              })}
            </nav>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="mt-5 w-full rounded-control px-3 py-2 text-left text-sm text-text-muted transition-colors hover:text-sale disabled:opacity-50"
            >
              {loggingOut ? "Signing out…" : "Sign out"}
            </button>
          </div>
        </aside>

        {/* Main content */}
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </Container>
  );
}
