import * as Sentry from "@sentry/nextjs";

// Env-gated: with no SENTRY_DSN this is a complete no-op (dev stays quiet).
Sentry.init({
  dsn: process.env.SENTRY_DSN,
  enabled: Boolean(process.env.SENTRY_DSN),
  tracesSampleRate: 0.1,
  environment: process.env.NODE_ENV,
});
