/** Money is stored as integer paisa; the UI always shows PKR. */

/** paisa (int) → "Rs 1,234.50" display string. */
export function formatPKR(paisa: number): string {
  const rupees = paisa / 100;
  return new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(rupees);
}

/** paisa (int) → rupees number, for prefilling PKR inputs. */
export function paisaToRupees(paisa: number): number {
  return Math.round(paisa) / 100;
}

/** rupees (string/number from a PKR input) → integer paisa for submitting. */
export function rupeesToPaisa(rupees: number | string): number {
  const n = typeof rupees === "string" ? Number(rupees) : rupees;
  if (Number.isNaN(n)) return 0;
  return Math.round(n * 100);
}

export function formatDate(value: string | Date): string {
  const d = typeof value === "string" ? new Date(value) : value;
  return d.toLocaleDateString("en-PK", { year: "numeric", month: "short", day: "numeric" });
}

export function formatDateTime(value: string | Date): string {
  const d = typeof value === "string" ? new Date(value) : value;
  return d.toLocaleString("en-PK", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
