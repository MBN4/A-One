"use client";

import * as React from "react";
import { storefrontApi } from "@/components/storefront/lib/api";
import { Button } from "@/components/storefront/ui/Button";
import type { AddressDTO } from "@/components/storefront/lib/api";
import { toast } from "sonner";


interface AddrForm {
  line1: string;
  city: string;
  phone: string;
  isDefault: boolean;
}

const EMPTY_FORM: AddrForm = { line1: "", city: "", phone: "", isDefault: false };

function Field({
  id,
  label,
  error,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { id: string; label: string; error?: string }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-text-primary">
        {label}
      </label>
      <input
        id={id}
        className={`mt-1 block w-full rounded-control border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-accent focus:ring-offset-1 ${
          error ? "border-sale" : "border-border bg-surface"
        }`}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-sale">{error}</p>}
    </div>
  );
}

export default function AddressesPage() {
  const [addresses, setAddresses] = React.useState<AddressDTO[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [showForm, setShowForm] = React.useState(false);
  const [editId, setEditId] = React.useState<string | null>(null);
  const [form, setForm] = React.useState<AddrForm>(EMPTY_FORM);
  const [errors, setErrors] = React.useState<Partial<AddrForm & { form: string }>>({});
  const [submitting, setSubmitting] = React.useState(false);

  function load() {
    return storefrontApi.account.addresses
      .list()
      .then((r) => setAddresses(r.addresses))
      .catch(() => setAddresses([]));
  }

  React.useEffect(() => {
    load().finally(() => setLoading(false));
  }, []);

  function openAdd() {
    setEditId(null);
    setForm({ ...EMPTY_FORM, isDefault: addresses.length === 0 });
    setErrors({});
    setShowForm(true);
  }

  function openEdit(addr: AddressDTO) {
    setEditId(addr.id);
    setForm({ line1: addr.line1, city: addr.city, phone: addr.phone, isDefault: addr.isDefault });
    setErrors({});
    setShowForm(true);
  }

  function validate() {
    const e: typeof errors = {};
    if (!form.line1.trim()) e.line1 = "Address is required";
    if (!form.city.trim()) e.city = "City is required";
    if (!form.phone.trim()) e.phone = "Phone is required";
    return e;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setErrors({});
    setSubmitting(true);
    try {
      if (editId) {
        await storefrontApi.account.addresses.update(editId, form);
        toast.success("Address updated");
      } else {
        await storefrontApi.account.addresses.create(form);
        toast.success("Address added");
      }
      await load();
      setShowForm(false);
    } catch {
      setErrors({ form: "Failed to save address. Please try again." });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this address?")) return;
    await storefrontApi.account.addresses.delete(id).catch(() => null);
    toast.success("Address removed");
    await load();
  }

  async function handleSetDefault(id: string) {
    await storefrontApi.account.addresses.update(id, { isDefault: true }).catch(() => null);
    await load();
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-2xl font-bold text-text-primary">Addresses</h1>
        <Button size="sm" onClick={openAdd}>
          Add address
        </Button>
      </div>

      {loading ? (
        <div className="mt-6 space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-card bg-black/5" />
          ))}
        </div>
      ) : (
        <>
          {addresses.length === 0 && !showForm && (
            <div className="mt-6 rounded-card border border-border bg-surface px-5 py-10 text-center text-sm text-text-muted">
              No saved addresses yet.
            </div>
          )}

          <ul className="mt-4 space-y-3">
            {addresses.map((addr) => (
              <li
                key={addr.id}
                className="flex items-start justify-between rounded-card border border-border bg-surface p-4"
              >
                <div className="text-sm">
                  <p className="font-medium text-text-primary">
                    {addr.line1}, {addr.city}
                  </p>
                  <p className="text-text-muted">{addr.phone}</p>
                  {addr.isDefault && (
                    <span className="mt-1 inline-block rounded-full bg-accent/10 px-2 py-0.5 text-xs font-medium text-accent-dark">
                      Default
                    </span>
                  )}
                </div>
                <div className="flex shrink-0 gap-2 text-xs">
                  {!addr.isDefault && (
                    <button
                      type="button"
                      onClick={() => handleSetDefault(addr.id)}
                      className="text-text-muted hover:underline"
                    >
                      Set default
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openEdit(addr)}
                    className="text-text-muted hover:underline"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(addr.id)}
                    className="text-sale hover:underline"
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>

          {showForm && (
            <div className="mt-6 rounded-card border border-border bg-surface p-5">
              <h2 className="font-heading text-base font-semibold text-text-primary">
                {editId ? "Edit address" : "New address"}
              </h2>
              {errors.form && (
                <p className="mt-2 text-xs text-sale">{errors.form}</p>
              )}
              <form onSubmit={handleSubmit} className="mt-4 space-y-3" noValidate>
                <Field
                  id="line1"
                  label="Address line"
                  value={form.line1}
                  onChange={(e) => setForm((f) => ({ ...f, line1: e.target.value }))}
                  error={errors.line1 as string | undefined}
                  disabled={submitting}
                />
                <Field
                  id="city"
                  label="City"
                  value={form.city}
                  onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                  error={errors.city as string | undefined}
                  disabled={submitting}
                />
                <Field
                  id="addr-phone"
                  label="Phone"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  error={errors.phone as string | undefined}
                  disabled={submitting}
                />
                <label className="flex items-center gap-2 text-sm text-text-primary">
                  <input
                    type="checkbox"
                    checked={form.isDefault}
                    onChange={(e) => setForm((f) => ({ ...f, isDefault: e.target.checked }))}
                    className="rounded border-border"
                    disabled={submitting}
                  />
                  Set as default address
                </label>
                <div className="flex gap-2 pt-1">
                  <Button type="submit" size="sm" disabled={submitting}>
                    {submitting ? "Saving…" : "Save"}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setShowForm(false)}
                    disabled={submitting}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </div>
          )}
        </>
      )}
    </div>
  );
}
