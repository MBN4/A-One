/** Money + text helpers for the storefront. Prices are stored as integer
 *  paisa (1 rupee = 100 paisa) and displayed in PKR. */

/** Format integer paisa as a PKR string, e.g. 249900 -> "Rs 2,499". */
export function formatPKR(paisa: number): string {
  const rupees = Math.round(paisa) / 100;
  const hasFraction = Math.round(paisa) % 100 !== 0;
  return `Rs ${rupees.toLocaleString("en-PK", {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

/** Percentage off when a compareAtPrice is higher than the current price. */
export function percentOff(price: number, compareAtPrice: number | null): number | null {
  if (!compareAtPrice || compareAtPrice <= price) return null;
  return Math.round(((compareAtPrice - price) / compareAtPrice) * 100);
}

/** True when a product should show a sale badge / strikethrough. */
export function isOnSale(price: number, compareAtPrice: number | null): boolean {
  return !!compareAtPrice && compareAtPrice > price;
}
