"use client";

import * as React from "react";
import { storefrontApi } from "./lib/api";
import type { Announcement } from "./lib/types";

const ROTATE_MS = 5000;

/**
 * Thin dark bar at the very top. Fetches active announcements from the public
 * `/api/announcements` route. With multiple messages it cross-fades between
 * them on a gentle 5s timer (one message shown at a time — tasteful, no
 * repetition). Renders nothing when there are no active announcements.
 */
export function AnnouncementBar() {
  const [items, setItems] = React.useState<Announcement[]>([]);
  const [index, setIndex] = React.useState(0);

  React.useEffect(() => {
    let alive = true;
    storefrontApi
      .announcements()
      .then((a) => alive && setItems(a))
      .catch(() => {
        /* bar is non-critical — stay silent on failure */
      });
    return () => {
      alive = false;
    };
  }, []);

  React.useEffect(() => {
    if (items.length < 2) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % items.length), ROTATE_MS);
    return () => clearInterval(id);
  }, [items.length]);

  if (items.length === 0) return null;

  const current = items[index] ?? items[0];

  return (
    <div className="bg-button-dark text-white">
      <div
        className="mx-auto flex h-9 max-w-container items-center justify-center px-4 text-center"
        aria-live="polite"
        role="status"
      >
        <p key={current.id} className="animate-fade-in text-xs font-medium tracking-wide sm:text-sm">
          {current.text}
        </p>
      </div>
    </div>
  );
}
