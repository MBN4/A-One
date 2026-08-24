import Link from "next/link";

/** Section title + optional "View all" link, used across home sections. */
export function SectionHeading({
  title,
  href,
  as: Tag = "h2",
}: {
  title: string;
  href?: string;
  as?: "h2" | "h3";
}) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <Tag className="text-xl font-semibold tracking-tight sm:text-2xl">{title}</Tag>
      {href && (
        <Link
          href={href}
          className="shrink-0 text-sm font-medium text-accent-dark hover:text-accent"
        >
          View all →
        </Link>
      )}
    </div>
  );
}
