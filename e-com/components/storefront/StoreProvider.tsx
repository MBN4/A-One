"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { storefrontApi, ApiError } from "./lib/api";
import type { Brand, GroupedCollections, Me } from "./lib/types";

/**
 * Client-side store context shared across the storefront: menu data, the
 * current customer, the wishlist (ids + count), the quick-view modal target,
 * and a guest login-prompt used by auth-gated actions (wishlist).
 *
 * Cart state lives in a separate <CartProvider> (see lib/cart-context). Menu +
 * auth + wishlist are fetched once per mount and cached here so children don't
 * each hit the API. These endpoints are Redis-cached server-side.
 */

interface StoreContextValue {
  // Menu data
  collections: GroupedCollections | null;
  brands: Brand[] | null;
  menuLoading: boolean;

  // Auth
  me: Me | null;
  authReady: boolean;
  refreshAuth: () => Promise<void>;

  // Wishlist
  wishlistIds: Set<string>;
  wishlistCount: number;
  isWishlisted: (productId: string) => boolean;
  toggleWishlist: (productId: string) => Promise<void>;
  refreshWishlist: () => Promise<void>;

  // Quick view
  quickViewSlug: string | null;
  openQuickView: (slug: string) => void;
  closeQuickView: () => void;

  // Guest login prompt (shown when an auth-gated action is used by a guest)
  loginPromptOpen: boolean;
  promptLogin: () => void;
  closeLoginPrompt: () => void;
}

const StoreContext = React.createContext<StoreContextValue | null>(null);

export function useStore(): StoreContextValue {
  const ctx = React.useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within <StoreProvider>");
  return ctx;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const [collections, setCollections] = React.useState<GroupedCollections | null>(null);
  const [brands, setBrands] = React.useState<Brand[] | null>(null);
  const [menuLoading, setMenuLoading] = React.useState(true);

  const [me, setMe] = React.useState<Me | null>(null);
  const [authReady, setAuthReady] = React.useState(false);

  const [wishlistIds, setWishlistIds] = React.useState<Set<string>>(new Set());
  const [quickViewSlug, setQuickViewSlug] = React.useState<string | null>(null);
  const [loginPromptOpen, setLoginPromptOpen] = React.useState(false);

  // Menu data — fetched once.
  React.useEffect(() => {
    let alive = true;
    Promise.allSettled([storefrontApi.collections(), storefrontApi.brands()])
      .then(([c, b]) => {
        if (!alive) return;
        if (c.status === "fulfilled") setCollections(c.value);
        if (b.status === "fulfilled") setBrands(b.value);
      })
      .finally(() => alive && setMenuLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  const refreshWishlist = React.useCallback(async () => {
    const items = await storefrontApi.wishlist.list().catch(() => null);
    if (items) setWishlistIds(new Set(items.map((p) => p.id)));
  }, []);

  // Auth + wishlist — fetched once; wishlist only when logged in.
  React.useEffect(() => {
    let alive = true;
    (async () => {
      const user = await storefrontApi.me().catch(() => null);
      if (!alive) return;
      setMe(user);
      setAuthReady(true);
      if (user) await refreshWishlist();
    })();
    return () => {
      alive = false;
    };
  }, [refreshWishlist]);

  const isWishlisted = React.useCallback(
    (productId: string) => wishlistIds.has(productId),
    [wishlistIds]
  );

  const toggleWishlist = React.useCallback(
    async (productId: string) => {
      // Wishlist requires auth — show a login prompt (no crash) for guests.
      if (!me) {
        setLoginPromptOpen(true);
        return;
      }
      const wasIn = wishlistIds.has(productId);
      setWishlistIds((prev) => {
        const next = new Set(prev);
        if (wasIn) next.delete(productId);
        else next.add(productId);
        return next;
      });
      try {
        if (wasIn) await storefrontApi.wishlist.remove(productId);
        else await storefrontApi.wishlist.add(productId);
      } catch (err) {
        // Roll back on error; prompt login if the session expired.
        setWishlistIds((prev) => {
          const next = new Set(prev);
          if (wasIn) next.add(productId);
          else next.delete(productId);
          return next;
        });
        if (err instanceof ApiError && err.status === 401) {
          setMe(null);
          setLoginPromptOpen(true);
        }
      }
    },
    [me, wishlistIds]
  );

  const refreshAuth = React.useCallback(async () => {
    const user = await storefrontApi.me().catch(() => null);
    setMe(user);
    setAuthReady(true);
    if (user) await refreshWishlist();
    else setWishlistIds(new Set());
  }, [refreshWishlist]);

  const openQuickView = React.useCallback((slug: string) => setQuickViewSlug(slug), []);
  const closeQuickView = React.useCallback(() => setQuickViewSlug(null), []);
  const promptLogin = React.useCallback(() => setLoginPromptOpen(true), []);
  const closeLoginPrompt = React.useCallback(() => setLoginPromptOpen(false), []);

  const value: StoreContextValue = {
    collections,
    brands,
    menuLoading,
    me,
    authReady,
    refreshAuth,
    wishlistIds,
    wishlistCount: wishlistIds.size,
    isWishlisted,
    toggleWishlist,
    refreshWishlist,
    quickViewSlug,
    openQuickView,
    closeQuickView,
    loginPromptOpen,
    promptLogin,
    closeLoginPrompt,
  };

  // Close transient overlays on route change.
  React.useEffect(() => {
    setQuickViewSlug(null);
    setLoginPromptOpen(false);
  }, [pathname]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}
