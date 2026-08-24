"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/components/ui/cn";

const NAV: { href: string; label: string }[] = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/collections", label: "Collections" },
  { href: "/admin/brands", label: "Brands" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/banners", label: "Banners" },
  { href: "/admin/announcements", label: "Announcements" },
  { href: "/admin/pages", label: "Pages" },
];

function isActive(pathname: string, href: string): boolean {
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(href + "/");
}

export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-1 p-3">
      <div className="px-3 pb-3 pt-1">
        <span className="text-lg font-semibold tracking-tight text-white">Skin Store</span>
        <p className="text-xs text-neutral-400">Admin</p>
      </div>
      {NAV.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          onClick={onNavigate}
          className={cn(
            "rounded-md px-3 py-2 text-sm font-medium transition-colors",
            isActive(pathname, item.href)
              ? "bg-neutral-800 text-white"
              : "text-neutral-300 hover:bg-neutral-800/60 hover:text-white"
          )}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

/** Desktop persistent sidebar. */
export function Sidebar() {
  return (
    <aside className="hidden w-60 shrink-0 bg-neutral-900 md:block">
      <div className="sticky top-0 h-screen overflow-y-auto">
        <SidebarNav />
      </div>
    </aside>
  );
}
