"use client";

import * as React from "react";
import { useAuth } from "@/components/storefront/lib/useAuth";
import { storefrontApi, ApiError } from "@/components/storefront/lib/api";
import { Button } from "@/components/storefront/ui/Button";
import { toast } from "sonner";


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
        className={`mt-1 block w-full rounded-control border px-3 py-2.5 text-sm outline-none transition-colors focus:ring-2 focus:ring-accent focus:ring-offset-2 focus:ring-offset-bg-offwhite disabled:cursor-not-allowed disabled:opacity-60 ${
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

export default function ProfilePage() {
  const { customer, refresh } = useAuth();
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [errors, setErrors] = React.useState<{ name?: string; form?: string }>({});
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (customer) {
      setName(customer.name);
      setPhone((customer as unknown as { phone?: string }).phone ?? "");
    }
  }, [customer]);

  if (!customer) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errs: typeof errors = {};
    if (!name.trim()) errs.name = "Name is required";
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setErrors({});
    setSaving(true);
    try {
      await storefrontApi.account.profile.update({
        name: name.trim(),
        phone: phone.trim() || null,
      });
      await refresh();
      toast.success("Profile updated");
    } catch (err) {
      if (err instanceof ApiError && err.fields) {
        setErrors(err.fields as typeof errors);
      } else {
        setErrors({ form: "Failed to save. Please try again." });
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <h1 className="font-heading text-2xl font-bold text-text-primary">Profile</h1>
      <p className="mt-1 text-sm text-text-muted">Update your name and phone number.</p>

      {errors.form && (
        <div className="mt-4 rounded-control border border-sale/30 bg-sale/5 px-3 py-2 text-sm text-sale">
          {errors.form}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 max-w-md space-y-4" noValidate>
        <Field
          id="prof-name"
          label="Full name"
          type="text"
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={errors.name}
          disabled={saving}
        />
        <Field
          id="prof-email"
          label="Email"
          type="email"
          value={customer.email}
          disabled
          hint="Email cannot be changed for v1."
        />
        <Field
          id="prof-phone"
          label="Phone"
          type="tel"
          autoComplete="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          disabled={saving}
        />

        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save changes"}
        </Button>
      </form>
    </div>
  );
}
