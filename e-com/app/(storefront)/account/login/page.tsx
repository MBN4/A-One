"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Container } from "@/components/storefront/ui/Container";
import { Button } from "@/components/storefront/ui/Button";
import { storefrontApi, ApiError } from "@/components/storefront/lib/api";
import { useAuth } from "@/components/storefront/lib/useAuth";

function Field({
  id,
  label,
  error,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { id: string; label: string; error?: string }) {
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-text-primary">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={!!error}
        aria-describedby={errorId}
        className={`mt-1 block w-full rounded-control border px-3 py-2.5 text-sm outline-none transition-colors focus:ring-2 focus:ring-accent focus:ring-offset-2 focus:ring-offset-bg-offwhite ${
          error ? "border-sale" : "border-border bg-surface"
        }`}
        {...props}
      />
      {error && (
        <p id={errorId} className="mt-1 text-xs text-sale">
          {error}
        </p>
      )}
    </div>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect") ?? "/account";
  const { refresh } = useAuth();

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [errors, setErrors] = React.useState<{ email?: string; password?: string; form?: string }>({});
  const [pending, setPending] = React.useState(false);

  function validate() {
    const e: typeof errors = {};
    if (!email.trim()) e.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = "Enter a valid email";
    if (!password) e.password = "Password is required";
    return e;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setErrors({});
    setPending(true);
    try {
      await storefrontApi.auth.login({ email: email.trim().toLowerCase(), password });
      await refresh();
      router.replace(redirect);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fields) setErrors(err.fields as typeof errors);
        else setErrors({ form: err.message });
      } else {
        setErrors({ form: "Something went wrong. Please try again." });
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <Container className="flex min-h-[calc(100vh-12rem)] items-center justify-center py-12">
      <div className="w-full max-w-md">
        <div className="rounded-card border border-border bg-surface p-8 shadow-card">
          <h1 className="font-heading text-2xl font-bold text-text-primary">Sign in</h1>
          <p className="mt-1 text-sm text-text-muted">
            Welcome back. Enter your details to continue.
          </p>

          {errors.form && (
            <div className="mt-4 rounded-control border border-sale/30 bg-sale/5 px-3 py-2 text-sm text-sale">
              {errors.form}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <Field
              id="email"
              label="Email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={errors.email}
              disabled={pending}
            />
            <Field
              id="password"
              label="Password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={errors.password}
              disabled={pending}
            />

            <div className="flex items-center justify-end">
              <span className="text-xs text-text-muted">
                Forgot password?{" "}
                <span className="cursor-default text-text-muted/60">(coming soon)</span>
              </span>
            </div>

            <Button type="submit" className="w-full" disabled={pending}>
              {pending ? "Signing in…" : "Sign in"}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-text-muted">
            Don&apos;t have an account?{" "}
            <Link
              href={`/account/register${redirect !== "/account" ? `?redirect=${encodeURIComponent(redirect)}` : ""}`}
              className="font-medium text-text-primary underline hover:text-accent-dark"
            >
              Create account
            </Link>
          </p>
        </div>
      </div>
    </Container>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense fallback={
      <Container className="flex min-h-[calc(100vh-12rem)] items-center justify-center py-12">
        <div className="h-64 w-full max-w-md animate-pulse rounded-card bg-black/5" />
      </Container>
    }>
      <LoginForm />
    </React.Suspense>
  );
}
