"use client";

import * as React from "react";
import Link from "next/link";
import { Container } from "./ui/Container";
import { Button } from "./ui/Button";
import { PhoneIcon, MailIcon, WhatsAppIcon } from "./ui/icons";

const quickLinks = [
  { label: "About Us", href: "/pages/about" },
  { label: "Contact", href: "/pages/contact" },
  { label: "All Collections", href: "/collections" },
  { label: "Track Order", href: "/account/orders" },
];

const policyLinks = [
  { label: "Shipping Policy", href: "/pages/shipping-policy" },
  { label: "Refund Policy", href: "/pages/refund-policy" },
  { label: "Terms of Service", href: "/pages/terms-of-service" },
  { label: "Privacy Policy", href: "/pages/privacy-policy" },
];

export function Footer() {
  const [email, setEmail] = React.useState("");
  const [subscribed, setSubscribed] = React.useState(false);

  return (
    <footer className="mt-16 border-t border-border bg-bg-offwhite-alt">
      <Container>
        <div className="grid grid-cols-1 gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand + contact */}
          <div>
            <p className="font-heading text-xl font-bold">
              Skin<span className="text-accent">Store</span>
            </p>
            <p className="mt-3 max-w-xs text-sm text-text-muted">
              Authentic skincare, K-Beauty, makeup and fragrances delivered across Pakistan.
            </p>
            <ul className="mt-4 space-y-2 text-sm text-text-muted">
              <li className="flex items-center gap-2">
                <PhoneIcon width={16} height={16} className="text-accent" />
                <a href="tel:+920000000000" className="hover:text-text-primary">
                  +92 000 0000000
                </a>
              </li>
              <li className="flex items-center gap-2">
                <WhatsAppIcon width={16} height={16} className="text-accent" />
                <a href="https://wa.me/920000000000" className="hover:text-text-primary">
                  WhatsApp
                </a>
              </li>
              <li className="flex items-center gap-2">
                <MailIcon width={16} height={16} className="text-accent" />
                <a href="mailto:hello@skinstore.pk" className="hover:text-text-primary">
                  hello@skinstore.pk
                </a>
              </li>
            </ul>
          </div>

          {/* Quick links */}
          <nav aria-label="Quick links">
            <h2 className="text-sm font-semibold uppercase tracking-wide">Shop</h2>
            <ul className="mt-4 space-y-2 text-sm text-text-muted">
              {quickLinks.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="hover:text-text-primary">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Policy links */}
          <nav aria-label="Policies">
            <h2 className="text-sm font-semibold uppercase tracking-wide">Help</h2>
            <ul className="mt-4 space-y-2 text-sm text-text-muted">
              {policyLinks.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="hover:text-text-primary">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Newsletter (UI only for now) */}
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wide">Newsletter</h2>
            <p className="mt-4 text-sm text-text-muted">
              Get skincare tips and exclusive offers in your inbox.
            </p>
            <form
              className="mt-3 flex flex-col gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (email.trim()) setSubscribed(true);
              }}
            >
              <label htmlFor="newsletter-email" className="sr-only">
                Email address
              </label>
              <input
                id="newsletter-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@email.com"
                className="h-11 rounded-control border border-border bg-surface px-3 text-sm outline-none focus:border-accent"
              />
              <Button type="submit" size="sm" className="w-full">
                {subscribed ? "Subscribed ✓" : "Subscribe"}
              </Button>
            </form>
          </div>
        </div>

        {/* Trust / payment row */}
        <div className="flex flex-col items-center gap-4 border-t border-border py-6 sm:flex-row sm:justify-between">
          <p className="text-xs text-text-muted">
            © {2026} SkinStore. All rights reserved.
          </p>
          <div className="flex items-center gap-2" aria-label="Accepted payment methods">
            {["COD", "JazzCash", "EasyPaisa", "Visa", "Mastercard"].map((p) => (
              <span
                key={p}
                className="rounded border border-border bg-surface px-2 py-1 text-[10px] font-medium text-text-muted"
              >
                {p}
              </span>
            ))}
          </div>
        </div>
      </Container>
    </footer>
  );
}
