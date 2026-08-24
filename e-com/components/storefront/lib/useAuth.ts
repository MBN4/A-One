"use client";

import { useRouter } from "next/navigation";
import { useStore } from "@/components/storefront/StoreProvider";
import { storefrontApi } from "./api";
import type { Me } from "./types";

export interface UseAuthReturn {
  customer: Me | null;
  loading: boolean;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
}

/**
 * Thin hook wrapping the store's auth state. Uses `StoreProvider` as the
 * single source of truth so the header and all account pages stay in sync.
 */
export function useAuth(): UseAuthReturn {
  const { me, authReady, refreshAuth } = useStore();
  const router = useRouter();

  async function logout(): Promise<void> {
    await storefrontApi.auth.logout().catch(() => null);
    await refreshAuth();
    router.push("/");
  }

  return {
    customer: me,
    loading: !authReady,
    refresh: refreshAuth,
    logout,
  };
}
