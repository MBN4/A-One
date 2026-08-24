"use client";

import * as React from "react";
import { cn } from "@/components/ui/cn";
import { CloseIcon } from "./icons";

type Side = "right" | "center" | "bottom";

const panelPosition: Record<Side, string> = {
  right: "absolute right-0 top-0 h-full w-full max-w-md animate-slide-in-right",
  center:
    "absolute left-1/2 top-1/2 w-full max-w-lg -translate-x-1/2 -translate-y-1/2 max-h-[90vh] rounded-card animate-fade-in",
  bottom: "absolute inset-x-0 bottom-0 max-h-[85vh] rounded-t-card animate-slide-in-up",
};

/**
 * Accessible overlay used by the cart/compare drawers and the quick-view /
 * login modals. Handles: portal-free fixed layer, backdrop click to close,
 * ESC to close, body-scroll lock, focus trap, and focus restore on close.
 */
export function Overlay({
  open,
  onClose,
  side = "right",
  label,
  children,
  className,
}: {
  open: boolean;
  onClose: () => void;
  side?: Side;
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  const panelRef = React.useRef<HTMLDivElement>(null);
  const restoreRef = React.useRef<HTMLElement | null>(null);

  React.useEffect(() => {
    if (!open) return;
    restoreRef.current = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";

    // Focus the first focusable element (or the panel itself).
    const panel = panelRef.current;
    const focusable = panel?.querySelector<HTMLElement>(
      'a[href],button:not([disabled]),textarea,input,select,[tabindex]:not([tabindex="-1"])'
    );
    (focusable ?? panel)?.focus();

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.key !== "Tab" || !panel) return;
      const nodes = Array.from(
        panel.querySelectorAll<HTMLElement>(
          'a[href],button:not([disabled]),textarea,input,select,[tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => el.offsetParent !== null);
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      document.body.style.overflow = "";
      restoreRef.current?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label={label}>
      <div className="absolute inset-0 bg-black/40 animate-fade-in" onClick={onClose} />
      <div
        ref={panelRef}
        tabIndex={-1}
        className={cn(
          "flex flex-col bg-surface shadow-drawer outline-none",
          panelPosition[side],
          className
        )}
      >
        {children}
      </div>
    </div>
  );
}

/** Standard drawer/modal header with a title + close button. */
export function OverlayHeader({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-border px-5 py-4">
      <h2 className="font-heading text-lg font-semibold">{title}</h2>
      <div className="flex items-center gap-2">
        {children}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="grid h-9 w-9 place-items-center rounded-full hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <CloseIcon />
        </button>
      </div>
    </div>
  );
}
