"use client";

import * as React from "react";
import { toast } from "sonner";

/**
 * Compare state = React Context, persisted to localStorage. Stores only product
 * ids (cap 4). The compare drawer fetches full data per id from `/api/products`
 * when opened, so — like the cart — no price is ever trusted from local storage.
 */

const KEY = "ss_compare";
export const MAX_COMPARE = 4;

interface CompareContextValue {
  ids: string[];
  count: number;
  isOpen: boolean;
  has: (id: string) => boolean;
  toggle: (id: string) => void;
  remove: (id: string) => void;
  clear: () => void;
  open: () => void;
  close: () => void;
}

const CompareContext = React.createContext<CompareContextValue | null>(null);

export function useCompare(): CompareContextValue {
  const ctx = React.useContext(CompareContext);
  if (!ctx) throw new Error("useCompare must be used within <CompareProvider>");
  return ctx;
}

function read(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string").slice(0, MAX_COMPARE) : [];
  } catch {
    return [];
  }
}

export function CompareProvider({ children }: { children: React.ReactNode }) {
  const [ids, setIds] = React.useState<string[]>([]);
  const [isOpen, setIsOpen] = React.useState(false);

  React.useEffect(() => {
    setIds(read());
    const onStorage = () => setIds(read());
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const persist = React.useCallback((next: string[]) => {
    setIds(next);
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* ignore quota errors */
    }
  }, []);

  const toggle = React.useCallback(
    (id: string) => {
      const current = read();
      if (current.includes(id)) {
        persist(current.filter((x) => x !== id));
        return;
      }
      if (current.length >= MAX_COMPARE) {
        toast.error(`You can compare up to ${MAX_COMPARE} products`);
        return;
      }
      persist([...current, id]);
    },
    [persist]
  );

  const remove = React.useCallback((id: string) => persist(read().filter((x) => x !== id)), [persist]);
  const clear = React.useCallback(() => persist([]), [persist]);

  const value: CompareContextValue = {
    ids,
    count: ids.length,
    isOpen,
    has: (id) => ids.includes(id),
    toggle,
    remove,
    clear,
    open: () => setIsOpen(true),
    close: () => setIsOpen(false),
  };

  return <CompareContext.Provider value={value}>{children}</CompareContext.Provider>;
}
