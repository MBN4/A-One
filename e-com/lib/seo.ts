import type { Metadata } from "next";

/** Site-wide constants used for SEO defaults and structured data. */
export const siteConfig = {
  name: "Skin Store",
  title: "Skin Store — Beauty & Skincare in Pakistan",
  description:
    "Shop authentic skincare, hair care, makeup, K-Beauty and fragrances from your favourite brands. Cash on delivery across Pakistan.",
  /** Base URL used for absolute canonical/OG URLs. Override via NEXT_PUBLIC_SITE_URL. */
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://skinstore.pk",
  ogImage: "/og-image.png",
  twitter: "@skinstore",
} as const;

const metadataBase = new URL(siteConfig.url);

/** Default metadata applied at the root layout (title template + OG + Twitter). */
export const defaultMetadata: Metadata = {
  metadataBase,
  title: {
    default: siteConfig.title,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  keywords: [
    "skincare",
    "beauty",
    "makeup",
    "K-Beauty",
    "hair care",
    "fragrances",
    "Pakistan",
  ],
  openGraph: {
    type: "website",
    siteName: siteConfig.name,
    title: siteConfig.title,
    description: siteConfig.description,
    url: siteConfig.url,
    images: [{ url: siteConfig.ogImage, width: 1200, height: 630, alt: siteConfig.name }],
  },
  twitter: {
    card: "summary_large_image",
    site: siteConfig.twitter,
    title: siteConfig.title,
    description: siteConfig.description,
    images: [siteConfig.ogImage],
  },
  robots: { index: true, follow: true },
};

/**
 * Per-page metadata helper. Pass a page title/description/path and it composes
 * canonical + OG/Twitter on top of the site defaults. The title template in the
 * root layout appends " | Skin Store" automatically, so pass the bare title.
 */
export function buildMetadata({
  title,
  description,
  path = "/",
  image,
  noIndex = false,
}: {
  title?: string;
  description?: string;
  path?: string;
  image?: string;
  noIndex?: boolean;
} = {}): Metadata {
  const desc = description ?? siteConfig.description;
  const canonical = path;
  const ogImage = image ?? siteConfig.ogImage;
  return {
    title,
    description: desc,
    alternates: { canonical },
    openGraph: {
      title: title ?? siteConfig.title,
      description: desc,
      url: canonical,
      type: "website",
      images: [{ url: ogImage, width: 1200, height: 630, alt: title ?? siteConfig.name }],
    },
    twitter: {
      card: "summary_large_image",
      title: title ?? siteConfig.title,
      description: desc,
      images: [ogImage],
    },
    ...(noIndex ? { robots: { index: false, follow: false } } : {}),
  };
}
