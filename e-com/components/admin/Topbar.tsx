"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { adminApi } from "./lib/adminApi";
import { Button } from "@/components/ui/button";
import { SidebarNav } from "./Sidebar";

export function Topbar() {
  const router = useRouter();
  const qc = useQueryClient();
  const [drawer, setDrawer] = React.useState(false);
  const [loggingOut, setLoggingOut] = React.useState(false);

  const { data } = useQuery({
    queryKey: ["admin", "me"],
    queryFn: adminApi.auth.me,
    retry: false,
  });

  async function logout() {
    setLoggingOut(true);
    try {
      await adminApi.auth.logout();
      qc.clear();
      toast.success("Logged out");
      router.replace("/admin/login");
    } catch {
      toast.error("Could not log out");
      setLoggingOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-neutral-200 bg-white px-4">
      <div className="flex items-center gap-3">
        <button
          className="rounded-md p-2 text-neutral-600 hover:bg-neutral-100 md:hidden"
          onClick={() => setDrawer(true)}
          aria-label="Open menu"
        >
          <span className="block h-0.5 w-5 bg-current" />
          <span className="mt-1 block h-0.5 w-5 bg-current" />
          <span className="mt-1 block h-0.5 w-5 bg-current" />
        </button>
        <span className="font-semibold text-neutral-900">Skin Store Admin</span>
      </div>
      <div className="flex items-center gap-3">
        <span className="hidden text-sm text-neutral-500 sm:inline">{data?.admin.email}</span>
        <Button variant="outline" size="sm" onClick={logout} loading={loggingOut}>
          Logout
        </Button>
      </div>

      {/* Mobile drawer */}
      {drawer && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setDrawer(false)} aria-hidden />
          <div className="absolute left-0 top-0 h-full w-64 overflow-y-auto bg-neutral-900 shadow-xl">
            <SidebarNav onNavigate={() => setDrawer(false)} />
          </div>
        </div>
      )}
    </header>
  );
}
