import { cn } from "@/components/ui/cn";
import { formatPKR, isOnSale, percentOff } from "@/components/storefront/lib/format";

/**
 * Renders a PKR price from integer paisa. When `compareAtPrice` is higher than
 * `price`, shows the sale price in the sale colour, the original struck
 * through, and an optional "-N%" tag.
 */
export function Price({
  price,
  compareAtPrice,
  size = "md",
  showPercent = true,
  className,
}: {
  price: number;
  compareAtPrice?: number | null;
  size?: "sm" | "md" | "lg";
  showPercent?: boolean;
  className?: string;
}) {
  const onSale = isOnSale(price, compareAtPrice ?? null);
  const off = percentOff(price, compareAtPrice ?? null);

  const currentSize =
    size === "lg" ? "text-2xl" : size === "sm" ? "text-sm" : "text-base";
  const compareSize = size === "lg" ? "text-base" : "text-sm";

  return (
    <div className={cn("flex flex-wrap items-baseline gap-x-2 gap-y-0.5", className)}>
      <span
        className={cn(
          "font-semibold tabular-nums",
          currentSize,
          onSale ? "text-sale" : "text-text-primary"
        )}
      >
        {formatPKR(price)}
      </span>
      {onSale && (
        <>
          <span className={cn("text-text-muted line-through tabular-nums", compareSize)}>
            {formatPKR(compareAtPrice as number)}
          </span>
          {showPercent && off !== null && (
            <span className={cn("font-semibold text-sale", compareSize)}>-{off}%</span>
          )}
        </>
      )}
    </div>
  );
}
