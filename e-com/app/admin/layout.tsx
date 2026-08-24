"use client";

import { usePathname } from "next/navigation";
import { AdminProviders } from "@/components/admin/Providers";
import { Sidebar } from "@/components/admin/Sidebar";
import { Topbar } from "@/components/admin/Topbar";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isLogin = pathname === "/admin/login";

  return (
    <AdminProviders>
      {isLogin ? (
        <div className="min-h-screen bg-neutral-100">{children}</div>
      ) : (
        <div className="flex min-h-screen bg-neutral-50 text-neutral-900">
          <Sidebar />
          <div className="flex min-w-0 flex-1 flex-col">
            <Topbar />
            <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">{children}</main>
          </div>
        </div>
      )}
    </AdminProviders>
  );
}
