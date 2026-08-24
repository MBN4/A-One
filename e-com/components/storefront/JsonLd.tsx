/**
 * Renders one or more JSON-LD objects as <script type="application/ld+json">.
 * Server-safe (no client JS). The payload is JSON.stringify'd and `<` is
 * escaped to `<` so a string value can never break out of the script tag.
 */
export function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return (
    <script
      type="application/ld+json"
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: json }}
    />
  );
}
