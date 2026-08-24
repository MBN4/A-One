"use client";

import * as React from "react";
import { storefrontApi, ApiError } from "@/components/storefront/lib/api";
import { Button } from "@/components/storefront/ui/Button";

interface FormErrors {
  name?: string;
  email?: string;
  phone?: string;
  message?: string;
  form?: string;
}

function Field({
  id,
  label,
  error,
  as = "input",
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  error?: string;
  as?: "input" | "textarea";
}) {
  const errorId = error ? `${id}-error` : undefined;
  const className = `mt-1 block w-full rounded-control border px-3 py-2.5 text-sm outline-none transition-colors focus:ring-2 focus:ring-accent focus:ring-offset-2 focus:ring-offset-bg-offwhite disabled:opacity-60 ${
    error ? "border-sale" : "border-border bg-surface"
  }`;
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-text-primary">
        {label}
      </label>
      {as === "textarea" ? (
        <textarea
          id={id}
          rows={5}
          aria-invalid={!!error}
          aria-describedby={errorId}
          className={className}
          {...(props as unknown as React.TextareaHTMLAttributes<HTMLTextAreaElement>)}
        />
      ) : (
        <input id={id} aria-invalid={!!error} aria-describedby={errorId} className={className} {...props} />
      )}
      {error && (
        <p id={errorId} className="mt-1 text-xs text-sale">
          {error}
        </p>
      )}
    </div>
  );
}

export function ContactForm() {
  const [form, setForm] = React.useState({ name: "", email: "", phone: "", message: "" });
  const [errors, setErrors] = React.useState<FormErrors>({});
  const [pending, setPending] = React.useState(false);
  const [sent, setSent] = React.useState(false);

  function set(field: keyof typeof form) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((prev) => ({ ...prev, [field]: e.target.value }));
  }

  function validate(): FormErrors {
    const e: FormErrors = {};
    if (!form.name.trim()) e.name = "Name is required";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "Enter a valid email";
    if (form.message.trim().length < 10) e.message = "Message must be at least 10 characters";
    return e;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    setErrors({});
    setPending(true);
    try {
      await storefrontApi.contact.submit({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim() || undefined,
        message: form.message.trim(),
      });
      setSent(true);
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

  if (sent) {
    return (
      <div className="rounded-card border border-border bg-surface px-5 py-4 text-sm text-text-primary">
        Thanks — we&apos;ve received your message and will get back to you soon.
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {errors.form && (
        <div className="rounded-control border border-sale/30 bg-sale/5 px-3 py-2 text-sm text-sale">
          {errors.form}
        </div>
      )}
      <Field id="contact-name" label="Full name" value={form.name} onChange={set("name")} error={errors.name} disabled={pending} />
      <Field id="contact-email" label="Email" type="email" value={form.email} onChange={set("email")} error={errors.email} disabled={pending} />
      <Field id="contact-phone" label="Phone (optional)" type="tel" value={form.phone} onChange={set("phone")} error={errors.phone} disabled={pending} />
      <Field id="contact-message" label="Message" as="textarea" value={form.message} onChange={set("message")} error={errors.message} disabled={pending} />
      <Button type="submit" disabled={pending}>
        {pending ? "Sending…" : "Send message"}
      </Button>
    </form>
  );
}
