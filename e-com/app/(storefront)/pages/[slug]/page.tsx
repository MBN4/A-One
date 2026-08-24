import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/storefront/ui/Container";
import { JsonLd } from "@/components/storefront/JsonLd";
import { ContactForm } from "@/components/storefront/ContactForm";
import { buildMetadata, siteConfig } from "@/lib/seo";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { getPage, getPageSlugs } from "@/lib/storefront-data";
import { PhoneIcon, MailIcon, WhatsAppIcon } from "@/components/storefront/ui/icons";

export const revalidate = 300; // ISR — 5 min

export async function generateStaticParams() {
  try {
    const slugs = await getPageSlugs();
    return slugs.map((slug) => ({ slug }));
  } catch {
    return [];
  }
}

function plainText(html: string): string {
  return html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const page = await getPage(params.slug);
  if (!page) return buildMetadata({ title: "Page not found", noIndex: true });

  const title = page.metaTitle || page.title;
  const description =
    page.metaDescription || plainText(page.body).slice(0, 160) || `${page.title} — ${siteConfig.name}`;

  return buildMetadata({
    title,
    description,
    path: `/pages/${page.slug}`,
  });
}

export default async function CmsPage({ params }: { params: { slug: string } }) {
  const page = await getPage(params.slug);
  if (!page) notFound();

  const crumbs = [
    { name: "Home", path: "/" },
    { name: page.title, path: `/pages/${page.slug}` },
  ];

  return (
    <>
      <JsonLd data={[breadcrumbJsonLd(crumbs)]} />

      <Container className="py-10">
        <nav aria-label="Breadcrumb" className="mb-6 text-sm text-text-muted">
          <Link href="/" className="hover:text-text-primary">
            Home
          </Link>
          <span className="mx-2">/</span>
          <span className="text-text-primary">{page.title}</span>
        </nav>

        <div className="mx-auto max-w-3xl">
          <h1 className="font-heading text-2xl font-bold text-text-primary sm:text-3xl">
            {page.title}
          </h1>

          <div
            className="mt-6 space-y-4 text-sm leading-relaxed text-text-muted [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-text-primary [&_h3]:mt-6 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-text-primary [&_a]:text-accent-dark [&_a]:underline [&_ul]:ml-5 [&_ul]:list-disc [&_ol]:ml-5 [&_ol]:list-decimal [&_li]:mt-1 [&_strong]:text-text-primary [&_p]:leading-relaxed"
            // page.body is sanitized server-side (Step 5 on write, re-sanitized in getPage) — never bypassed.
            dangerouslySetInnerHTML={{ __html: page.body }}
          />

          {page.slug === "contact" && (
            <div className="mt-10 grid gap-8 border-t border-border pt-8 sm:grid-cols-2">
              <div>
                <h2 className="text-lg font-semibold text-text-primary">Get in touch</h2>
                <ul className="mt-4 space-y-3 text-sm text-text-muted">
                  <li className="flex items-center gap-2">
                    <PhoneIcon className="text-accent" />
                    <a href="tel:+920000000000" className="hover:text-text-primary">
                      +92 000 0000000
                    </a>
                  </li>
                  <li className="flex items-center gap-2">
                    <WhatsAppIcon className="text-accent" />
                    <a href="https://wa.me/920000000000" className="hover:text-text-primary">
                      WhatsApp
                    </a>
                  </li>
                  <li className="flex items-center gap-2">
                    <MailIcon className="text-accent" />
                    <a href="mailto:hello@skinstore.pk" className="hover:text-text-primary">
                      hello@skinstore.pk
                    </a>
                  </li>
                </ul>
              </div>
              <div>
                <h2 className="text-lg font-semibold text-text-primary">Send a message</h2>
                <div className="mt-4">
                  <ContactForm />
                </div>
              </div>
            </div>
          )}
        </div>
      </Container>
    </>
  );
}
