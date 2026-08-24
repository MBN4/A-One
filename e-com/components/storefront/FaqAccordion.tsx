"use client";

import * as React from "react";
import { cn } from "@/components/ui/cn";
import { ChevronDown } from "./ui/icons";

export interface FaqItem {
  q: string;
  a: string;
}

/** Accessible single-open accordion (aria-expanded + region association). */
export function FaqAccordion({ items }: { items: FaqItem[] }) {
  const [open, setOpen] = React.useState<number | null>(0);

  return (
    <div className="mx-auto max-w-3xl divide-y divide-border rounded-card border border-border bg-surface">
      {items.map((item, i) => {
        const isOpen = open === i;
        return (
          <div key={i}>
            <h3>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`faq-panel-${i}`}
                id={`faq-trigger-${i}`}
                onClick={() => setOpen(isOpen ? null : i)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-medium hover:bg-bg-offwhite-alt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {item.q}
                <ChevronDown className={cn("shrink-0 transition-transform", isOpen && "rotate-180")} />
              </button>
            </h3>
            <div
              id={`faq-panel-${i}`}
              role="region"
              aria-labelledby={`faq-trigger-${i}`}
              hidden={!isOpen}
              className="px-5 pb-5 text-sm leading-relaxed text-text-muted"
            >
              {item.a}
            </div>
          </div>
        );
      })}
    </div>
  );
}
