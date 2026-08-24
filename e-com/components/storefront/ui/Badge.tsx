import * as React from "react";
import { cn } from "@/components/ui/cn";

type Tone = "sale" | "accent" | "neutral";

const tones: Record<Tone, string> = {
  sale: "bg-sale text-white",
  accent: "bg-accent text-white",
  neutral: "bg-text-primary/85 text-white",
};

/** Small pill label used for sale / status badges on product cards. */
export function Badge({
  tone = "neutral",
  className,
  children,
}: {
  tone?: Tone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-control px-2 py-0.5 text-xs font-semibold leading-none tracking-wide",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
