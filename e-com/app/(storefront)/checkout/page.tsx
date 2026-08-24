"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useCart } from "@/components/storefront/lib/cart-context";
import { useStore } from "@/components/storefront/StoreProvider";
import { storefrontApi, ApiError } from "@/components/storefront/lib/api";
import { formatPKR } from "@/components/storefront/lib/format";
import { Button } from "@/components/storefront/ui/Button";
import { Container } from "@/components/storefront/ui/Container";
import type { AddressDTO } from "@/components/storefront/lib/api";

interface ShippingForm {
  name: string;
  phone: string;
  city: string;
  line1: string;
  email: string;
  notes: string;
}

const EMPTY_FORM: ShippingForm = {
  name: "",
  phone: "",
  city: "",
  line1: "",
  email: "",
  notes: "",
};

function Field({
  id,
  label,
  required,
  error,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
}) {
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-text-primary">
        {label}
        {required && <span className="ml-0.5 text-sale">*</span>}
      </label>
      <input
        id={id}
        aria-invalid={!!error}
        aria-describedby={errorId}
        className={`mt-1 block w-full rounded-control border px-3 py-2.5 text-sm outline-none transition-colors focus:ring-2 focus:ring-accent focus:ring-offset-2 focus:ring-offset-bg-offwhite disabled:opacity-60 ${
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

export default function CheckoutPage() {
  const router = useRouter();
  const { server, lines, loading: cartLoading, clear } = useCart();
  const { me, authReady } = useStore();

  const [form, setForm] = React.useState<ShippingForm>(EMPTY_FORM);
  const [errors, setErrors] = React.useState<Partial<Record<keyof ShippingForm | "form", string>>>({});
  const [submitting, setSubmitting] = React.useState(false);
  const [addresses, setAddresses] = React.useState<AddressDTO[]>([]);
  const [selectedAddrId, setSelectedAddrId] = React.useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = React.useState<"COD" | "JAZZCASH" | "EASYPAISA">("COD");
  const [gatewaysEnabled, setGatewaysEnabled] = React.useState({ JAZZCASH: false, EASYPAISA: false });

  React.useEffect(() => {
    storefrontApi
      .paymentsConfig()
      .then((r) => setGatewaysEnabled(r.providers))
      .catch(() => {
        /* gateways stay disabled — COD remains available regardless */
      });
  }, []);

  // Redirect if cart is empty after it loads.
  React.useEffect(() => {
    if (!cartLoading && lines.length === 0) {
      router.replace("/cart");
    }
  }, [cartLoading, lines.length, router]);

  // Load saved addresses for logged-in users.
  React.useEffect(() => {
    if (!authReady) return;
    if (!me) return;
    storefrontApi.account.addresses
      .list()
      .then((r) => {
        setAddresses(r.addresses);
        const def = r.addresses.find((a) => a.isDefault) ?? r.addresses[0];
        if (def) {
          setSelectedAddrId(def.id);
          setForm((prev) => ({
            ...prev,
            name: me.name,
            phone: def.phone,
            city: def.city,
            line1: def.line1,
            email: me.email,
          }));
        } else {
          setForm((prev) => ({ ...prev, name: me.name, email: me.email }));
        }
      })
      .catch(() => {
        if (me) setForm((prev) => ({ ...prev, name: me.name, email: me.email }));
      });
  }, [authReady, me]);

  function applyAddress(addr: AddressDTO) {
    setSelectedAddrId(addr.id);
    setForm((prev) => ({ ...prev, phone: addr.phone, city: addr.city, line1: addr.line1 }));
  }

  function set(field: keyof ShippingForm) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setForm((prev) => ({ ...prev, [field]: e.target.value }));
      if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
    };
  }

  function validate() {
    const e: typeof errors = {};
    if (!form.name.trim()) e.name = "Full name is required";
    if (!form.phone.trim()) e.phone = "Phone is required";
    if (!form.city.trim()) e.city = "City is required";
    if (!form.line1.trim()) e.line1 = "Address is required";
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      e.email = "Enter a valid email";
    return e;
  }

  async function handlePlaceOrder(e: React.FormEvent) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setErrors({});

    if (!server || server.items.length === 0) {
      toast.error("Your cart appears to be empty. Please reload and try again.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: server.items.map((item) => ({ productId: item.productId, qty: item.qty })),
          shipping: {
            name: form.name.trim(),
            phone: form.phone.trim(),
            city: form.city.trim(),
            line1: form.line1.trim(),
            email: form.email.trim() || undefined,
            notes: form.notes.trim() || undefined,
          },
          paymentMethod,
        }),
      });

      const data = (await res.json()) as {
        order?: { orderNumber: string };
        payment?: { postUrl: string; fields: Record<string, string> };
        error?: string;
      };

      if (!res.ok) {
        if (res.status === 429) {
          toast.error("Too many requests — please wait a moment and try again.");
        } else {
          toast.error(data.error ?? "Failed to place order. Please try again.");
        }
        return;
      }

      clear();

      // Online gateway: auto-submit a hidden form to the hosted checkout page.
      // The gateway redirects back to /api/payments/[provider]/callback, which
      // verifies + reconciles the payment server-side and lands the user back
      // on the confirmation page.
      if (data.payment) {
        const gatewayForm = document.createElement("form");
        gatewayForm.method = "POST";
        gatewayForm.action = data.payment.postUrl;
        for (const [key, value] of Object.entries(data.payment.fields)) {
          const input = document.createElement("input");
          input.type = "hidden";
          input.name = key;
          input.value = value;
          gatewayForm.appendChild(input);
        }
        document.body.appendChild(gatewayForm);
        gatewayForm.submit();
        return;
      }

      router.replace(`/checkout/success/${data.order!.orderNumber}`);
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (cartLoading || !authReady) {
    return (
      <Container className="py-10">
        <div className="h-8 w-32 animate-pulse rounded bg-black/10" />
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
          <div className="h-96 animate-pulse rounded-card bg-black/5" />
          <div className="h-64 animate-pulse rounded-card bg-black/5" />
        </div>
      </Container>
    );
  }

  if (lines.length === 0) {
    return (
      <Container className="py-10 text-center text-sm text-text-muted">
        Redirecting to cart…
      </Container>
    );
  }

  const items = server?.items ?? [];
  const subtotal = server?.subtotal ?? 0;
  const shipping = server?.shipping ?? 0;
  const total = server?.total ?? 0;
  const hasUnavailable = (server?.unavailable?.length ?? 0) > 0;

  return (
    <Container className="py-8 sm:py-12">
      <h1 className="font-heading text-2xl font-bold text-text-primary">Checkout</h1>

      {hasUnavailable && (
        <div className="mt-4 rounded-control border border-sale/30 bg-sale/5 px-4 py-3 text-sm text-sale">
          Some items in your cart are no longer available and have been removed.
        </div>
      )}

      <form onSubmit={handlePlaceOrder} noValidate>
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
          {/* ── Left: Details form ─────────────────────────── */}
          <div className="space-y-6">
            {/* Saved addresses selector (logged-in only) */}
            {me && addresses.length > 0 && (
              <div className="rounded-card border border-border bg-surface p-5">
                <h2 className="font-heading text-base font-semibold text-text-primary">
                  Saved addresses
                </h2>
                <ul className="mt-3 space-y-2">
                  {addresses.map((addr) => (
                    <li key={addr.id}>
                      <label className="flex cursor-pointer items-start gap-3 rounded-control border border-border p-3 transition-colors hover:bg-black/3">
                        <input
                          type="radio"
                          name="savedAddr"
                          value={addr.id}
                          checked={selectedAddrId === addr.id}
                          onChange={() => applyAddress(addr)}
                          className="mt-0.5"
                        />
                        <span className="text-sm text-text-primary">
                          {addr.line1}, {addr.city}
                          {addr.isDefault && (
                            <span className="ml-2 text-xs text-text-muted">(default)</span>
                          )}
                        </span>
                      </label>
                    </li>
                  ))}
                  <li>
                    <label className="flex cursor-pointer items-center gap-3 rounded-control border border-dashed border-border p-3 text-sm text-text-muted">
                      <input
                        type="radio"
                        name="savedAddr"
                        value=""
                        checked={selectedAddrId === null}
                        onChange={() => setSelectedAddrId(null)}
                      />
                      Enter a new address
                    </label>
                  </li>
                </ul>
              </div>
            )}

            {/* Contact + delivery */}
            <div className="rounded-card border border-border bg-surface p-5">
              <h2 className="font-heading text-base font-semibold text-text-primary">
                Delivery details
              </h2>
              <div className="mt-4 space-y-4">
                <Field
                  id="co-name"
                  label="Full name"
                  required
                  type="text"
                  autoComplete="name"
                  value={form.name}
                  onChange={set("name")}
                  error={errors.name}
                  disabled={submitting}
                />
                <Field
                  id="co-phone"
                  label="Phone"
                  required
                  type="tel"
                  autoComplete="tel"
                  value={form.phone}
                  onChange={set("phone")}
                  error={errors.phone}
                  disabled={submitting}
                />
                <Field
                  id="co-city"
                  label="City"
                  required
                  type="text"
                  autoComplete="address-level2"
                  value={form.city}
                  onChange={set("city")}
                  error={errors.city}
                  disabled={submitting}
                />
                <Field
                  id="co-line1"
                  label="Full address"
                  required
                  type="text"
                  autoComplete="street-address"
                  value={form.line1}
                  onChange={set("line1")}
                  error={errors.line1}
                  disabled={submitting}
                />
                <Field
                  id="co-email"
                  label="Email (optional)"
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={set("email")}
                  error={errors.email}
                  disabled={submitting}
                />
                <div>
                  <label htmlFor="co-notes" className="block text-sm font-medium text-text-primary">
                    Order notes
                  </label>
                  <textarea
                    id="co-notes"
                    rows={3}
                    className="mt-1 block w-full rounded-control border border-border bg-surface px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2 disabled:opacity-60"
                    value={form.notes}
                    onChange={set("notes")}
                    disabled={submitting}
                    placeholder="Delivery instructions, landmark, etc."
                  />
                </div>
              </div>
            </div>

            {/* Payment method */}
            <div className="rounded-card border border-border bg-surface p-5">
              <h2 className="font-heading text-base font-semibold text-text-primary">Payment</h2>
              <div className="mt-3 space-y-2">
                <label
                  className={`flex cursor-pointer items-center gap-3 rounded-control border p-3 ${
                    paymentMethod === "COD" ? "border-accent/40 bg-accent/5" : "border-border"
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === "COD"}
                    onChange={() => setPaymentMethod("COD")}
                  />
                  <div>
                    <p className="text-sm font-medium text-text-primary">Cash on Delivery (COD)</p>
                    <p className="text-xs text-text-muted">Pay in cash when your order arrives.</p>
                  </div>
                </label>
                {(
                  [
                    { key: "JAZZCASH" as const, label: "JazzCash" },
                    { key: "EASYPAISA" as const, label: "Easypaisa" },
                  ]
                ).map(({ key, label }) => {
                  const enabled = gatewaysEnabled[key];
                  return (
                    <label
                      key={key}
                      className={`flex items-center gap-3 rounded-control border p-3 ${
                        !enabled
                          ? "cursor-not-allowed border-border opacity-50"
                          : paymentMethod === key
                          ? "cursor-pointer border-accent/40 bg-accent/5"
                          : "cursor-pointer border-border"
                      }`}
                    >
                      <input
                        type="radio"
                        name="payment"
                        disabled={!enabled}
                        checked={paymentMethod === key}
                        onChange={() => setPaymentMethod(key)}
                      />
                      <div>
                        <p className="text-sm font-medium text-text-primary">{label}</p>
                        <p className="text-xs text-text-muted">
                          {enabled ? "Pay online via " + label : "Coming soon"}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          {/* ── Right: Order summary ─────────────────────────── */}
          <div>
            <div className="sticky top-24 rounded-card border border-border bg-surface p-5">
              <h2 className="font-heading text-base font-semibold text-text-primary">
                Order summary
              </h2>

              {items.length === 0 ? (
                <div className="mt-4 text-sm text-text-muted">Validating cart…</div>
              ) : (
                <>
                  <ul className="mt-4 divide-y divide-border">
                    {items.map((item) => (
                      <li key={item.productId} className="flex items-center gap-3 py-3">
                        {item.image?.url && (
                          <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-control bg-bg-offwhite-alt">
                            <Image
                              src={item.image.url}
                              alt={item.image.alt ?? item.title}
                              fill
                              sizes="56px"
                              className="object-cover"
                            />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-2 text-xs font-medium text-text-primary">
                            {item.title}
                          </p>
                          <p className="text-xs text-text-muted">Qty {item.qty}</p>
                        </div>
                        <p className="shrink-0 text-sm font-medium text-text-primary">
                          {formatPKR(item.lineTotal)}
                        </p>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-4 space-y-1.5 border-t border-border pt-4 text-sm">
                    <div className="flex justify-between text-text-muted">
                      <span>Subtotal</span>
                      <span>{formatPKR(subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-text-muted">
                      <span>Shipping</span>
                      <span>{shipping === 0 ? "Free" : formatPKR(shipping)}</span>
                    </div>
                    {shipping > 0 && (
                      <p className="text-xs text-text-muted">
                        Free shipping on orders over {formatPKR(500000)}
                      </p>
                    )}
                    <div className="flex justify-between border-t border-border pt-2 font-semibold text-text-primary">
                      <span>Total</span>
                      <span>{formatPKR(total)}</span>
                    </div>
                  </div>
                </>
              )}

              {errors.form && <p className="mt-3 text-xs text-sale">{errors.form}</p>}

              <Button
                type="submit"
                className="mt-5 w-full"
                disabled={submitting || items.length === 0}
              >
                {submitting
                  ? "Placing order…"
                  : paymentMethod === "COD"
                  ? "Place order — COD"
                  : "Continue to payment"}
              </Button>

              <p className="mt-3 text-center text-xs text-text-muted">
                We&apos;ll call or SMS to confirm your order before dispatch.
              </p>
            </div>
          </div>
        </div>
      </form>

      <div className="mt-6 text-center text-xs text-text-muted">
        <Link href="/cart" className="hover:underline">
          ← Return to cart
        </Link>
      </div>
    </Container>
  );
}
