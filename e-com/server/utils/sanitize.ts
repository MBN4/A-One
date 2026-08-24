/**
 * Conservative server-side HTML sanitizer for stored rich text
 * (product descriptions, CMS `Page.body`). Goal: prevent stored XSS that
 * would later execute on the storefront, while preserving basic formatting.
 *
 * This is a denylist stripper (no external dependency). It removes dangerous
 * elements, inline event handlers, and javascript:/vbscript:/data: URIs.
 */

const DANGEROUS_TAGS = [
  "script",
  "style",
  "iframe",
  "object",
  "embed",
  "link",
  "meta",
  "base",
  "form",
  "svg",
  "math",
];

export function sanitizeHtml(input: string): string {
  let out = input;

  // Remove dangerous elements and their contents (script/style especially).
  for (const tag of DANGEROUS_TAGS) {
    const withContent = new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?</${tag}>`, "gi");
    const selfClosing = new RegExp(`<${tag}\\b[^>]*/?>`, "gi");
    out = out.replace(withContent, "").replace(selfClosing, "");
  }

  // Strip inline event handlers:  onclick="…"  onerror='…'  onload=…
  out = out.replace(/\son[a-z]+\s*=\s*"[^"]*"/gi, "");
  out = out.replace(/\son[a-z]+\s*=\s*'[^']*'/gi, "");
  out = out.replace(/\son[a-z]+\s*=\s*[^\s>]+/gi, "");

  // Neutralize dangerous URI schemes in href/src attributes.
  out = out.replace(
    /\s(href|src)\s*=\s*"(?:javascript|vbscript|data):[^"]*"/gi,
    ' $1="#"'
  );
  out = out.replace(
    /\s(href|src)\s*=\s*'(?:javascript|vbscript|data):[^']*'/gi,
    " $1='#'"
  );

  return out.trim();
}

/** Sanitize a value that may be undefined/null; returns the same shape. */
export function sanitizeOptional(input?: string | null): string | null | undefined {
  if (input === undefined) return undefined;
  if (input === null) return null;
  return sanitizeHtml(input);
}
