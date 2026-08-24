"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

/** App Router's top-level error boundary. Reports to Sentry when
 *  NEXT_PUBLIC_SENTRY_DSN is configured (no-op otherwise). */
export default function GlobalError({
  error,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
      Sentry.captureException(error);
    }
  }, [error]);

  return (
    <html>
      <body>
        <div style={{ padding: 40, textAlign: "center", fontFamily: "sans-serif" }}>
          <h1>Something went wrong</h1>
          <p>Please try refreshing the page.</p>
        </div>
      </body>
    </html>
  );
}
