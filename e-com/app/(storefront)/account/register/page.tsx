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
  hint,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  error?: string;
  hint?: string;
}) {
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-text-primary">
        {label}
      </label>
      {hint && <p className="text-xs text-text-muted">{hint}</p>}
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

interface FormErrors {
  name?: string;
  email?: string;
  phone?: string;
  password?: string;
  confirmPassword?: string;
  form?: string;
}

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect") ?? "/account";
  const { refresh } = useAuth();

  const [form, setForm] = React.useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = React.useState<FormErrors>({});
  const [pending, setPending] = React.useState(false);

  function set(field: keyof typeof form) {
    return (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((prev) => ({ ...prev, [field]: e.target.value }));
  }

  function validate(): FormErrors {
    const e: FormErrors = {};
    if (!form.name.trim()) e.name = "Name is required";
    if (!form.email.trim()) e.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "Enter a valid email";
    if (form.password.length < 8) e.password = "Password must be at least 8 characters";
    if (form.confirmPassword !== form.password) e.confirmPassword = "Passwords do not match";
    return e;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setErrors({});
    setPending(true);
    try {
      await storefrontApi.auth.register({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim() || undefined,
        password: form.password,
      });
      await refresh();
      router.replace(redirect);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fields) setErrors(err.fields as FormErrors);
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
          <h1 className="font-heading text-2xl font-bold text-text-primary">Create account</h1>
          <p className="mt-1 text-sm text-text-muted">
            Join Skin Store — free, takes less than a minute.
          </p>

          {errors.form && (
            <div className="mt-4 rounded-control border border-sale/30 bg-sale/5 px-3 py-2 text-sm text-sale">
              {errors.form}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <Field
              id="name"
              label="Full name"
              type="text"
              autoComplete="name"
              value={form.name}
              onChange={set("name")}
              error={errors.name}
              disabled={pending}
            />
            <Field
              id="email"
              label="Email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={set("email")}
              error={errors.email}
              disabled={pending}
            />
            <Field
              id="phone"
              label="Phone"
              type="tel"
              autoComplete="tel"
              hint="Optional — for order updates"
              value={form.phone}
              onChange={set("phone")}
              error={errors.phone}
              disabled={pending}
            />
            <Field
              id="password"
              label="Password"
              type="password"
              autoComplete="new-password"
              hint="Minimum 8 characters"
              value={form.password}
              onChange={set("password")}
              error={errors.password}
              disabled={pending}
            />
            <Field
              id="confirmPassword"
              label="Confirm password"
              type="password"
              autoComplete="new-password"
              value={form.confirmPassword}
              onChange={set("confirmPassword")}
              error={errors.confirmPassword}
              disabled={pending}
            />

            <Button type="submit" className="w-full" disabled={pending}>
              {pending ? "Creating account…" : "Create account"}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-text-muted">
            Already have an account?{" "}
            <Link
              href={`/account/login${redirect !== "/account" ? `?redirect=${encodeURIComponent(redirect)}` : ""}`}
              className="font-medium text-text-primary underline hover:text-accent-dark"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </Container>
  );
}

export default function RegisterPage() {
  return (
    <React.Suspense fallback={
      <Container className="flex min-h-[calc(100vh-12rem)] items-center justify-center py-12">
        <div className="h-80 w-full max-w-md animate-pulse rounded-card bg-black/5" />
      </Container>
    }>
      <RegisterForm />
    </React.Suspense>
  );
}
