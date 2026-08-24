"use client";

import * as React from "react";
import Link from "next/link";
import { cn } from "@/components/ui/cn";
import { Container } from "./ui/Container";
import { SearchBar } from "./SearchBar";
import { useStore } from "./StoreProvider";
import { useCart } from "./lib/cart-context";
import {
  SearchIcon,
  HeartIcon,
  CartIcon,
  UserIcon,
  MenuIcon,
  CloseIcon,
} from "./ui/icons";

export function Header() {
  const { me, wishlistCount } = useStore();
  const { count: cartCount, open: openCart } = useCart();
  const [scrolled, setScrolled] = React.useState(false);
  const [mobileSearch, setMobileSearch] = React.useState(false);

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const accountHref = me ? "/account" : "/account/login";

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b border-border bg-bg-offwhite/95 backdrop-blur transition-shadow",
        scrolled && "shadow-sm"
      )}
    >
      <Container>
        <div className="flex h-16 items-center gap-3">
          {/* Hamburger (mobile) */}
          <button
            type="button"
            className="grid h-10 w-10 place-items-center rounded-control hover:bg-black/5 md:hidden"
            aria-label="Open menu"
            onClick={() => window.dispatchEvent(new CustomEvent("storefront:open-menu"))}
          >
            <MenuIcon />
          </button>

          {/* Logo */}
          <Link href="/" className="shrink-0 font-heading text-xl font-bold tracking-tight sm:text-2xl">
            Skin<span className="text-accent">Store</span>
          </Link>

          {/* Search (desktop, center) */}
          <div className="mx-auto hidden w-full max-w-xl md:block">
            <SearchBar />
          </div>

          {/* Actions (right) */}
          <div className="ml-auto flex items-center gap-1 md:ml-0">
            <button
              type="button"
              className="grid h-10 w-10 place-items-center rounded-control hover:bg-black/5 md:hidden"
              aria-label="Search"
              onClick={() => setMobileSearch((v) => !v)}
            >
              {mobileSearch ? <CloseIcon /> : <SearchIcon />}
            </button>

            <Link
              href={accountHref}
              aria-label={me ? "My account" : "Sign in"}
              className="grid h-10 w-10 place-items-center rounded-control hover:bg-black/5"
            >
              <UserIcon />
            </Link>

            <Link
              href="/account/wishlist"
              aria-label={`Wishlist${wishlistCount ? `, ${wishlistCount} items` : ""}`}
              className="relative grid h-10 w-10 place-items-center rounded-control hover:bg-black/5"
            >
              <HeartIcon />
              {wishlistCount > 0 && <CountBadge>{wishlistCount}</CountBadge>}
            </Link>

            <button
              type="button"
              onClick={openCart}
              aria-label={`Cart${cartCount ? `, ${cartCount} items` : ""}`}
              className="relative grid h-10 w-10 place-items-center rounded-control hover:bg-black/5"
            >
              <CartIcon />
              {cartCount > 0 && <CountBadge>{cartCount}</CountBadge>}
            </button>
          </div>
        </div>

        {/* Search (mobile, expandable) */}
        {mobileSearch && (
          <div className="pb-3 md:hidden">
            <SearchBar autoFocus onNavigate={() => setMobileSearch(false)} />
          </div>
        )}
      </Container>
    </header>
  );
}

function CountBadge({ children }: { children: React.ReactNode }) {
  return (
    <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-[10px] font-semibold leading-none text-white">
      {children}
    </span>
  );
}
