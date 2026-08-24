"use client";

import type {
  Announcement,
  Brand,
  GroupedCollections,
  Me,
  Paginated,
  ProductCard,
} from "./types";

/**
 * Thin storefront fetch client. Talks ONLY to the public `/api/**` endpoints
 * over HTTP — never Prisma / /server. Uses relative URLs (browser) with
 * `credentials: "include"` so the httpOnly customer cookie rides along for
 * auth-gated calls (wishlist, /me, /account/**).
 */

export class ApiError extends Error {
  status: number;
  fields?: Record<string, string[]>;
  constructor(status: number, message: string, fields?: Record<string, string[]>) {
    super(message);
    this.status = status;
    this.fields = fields;
    this.name = "ApiError";
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    credentials: "include",
    ...init,
    headers: { Accept: "application/json", ...(init?.headers ?? {}) },
  });
  const body = (await res.json().catch(() => null)) as unknown;
  if (!res.ok) {
    const message =
      (body && typeof body === "object" && "error" in body
        ? String((body as { error: unknown }).error)
        : null) ?? `Request failed (${res.status})`;
    const fields =
      body && typeof body === "object" && "fields" in body
        ? (body as { fields: Record<string, string[]> }).fields
        : undefined;
    throw new ApiError(res.status, message, fields);
  }
  return body as T;
}

function getJson<T>(path: string, init?: RequestInit): Promise<T> {
  return request<T>(path, init);
}

function postJson<T>(path: string, body: unknown, method = "POST"): Promise<T> {
  return request<T>(path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

// ─── Public storefront endpoints ─────────────────────────────────────────────

export const storefrontApi = {
  collections: () => getJson<GroupedCollections>("/api/collections"),

  brands: () => getJson<{ brands: Brand[] }>("/api/brands").then((r) => r.brands),

  announcements: () =>
    getJson<{ items: Announcement[] }>("/api/announcements").then((r) => r.items),

  products: (query: Record<string, string | number | undefined> = {}) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== "") sp.set(k, String(v));
    }
    const qs = sp.toString();
    return getJson<Paginated<ProductCard>>(`/api/products${qs ? `?${qs}` : ""}`);
  },

  search: (q: string, signal?: AbortSignal) =>
    getJson<Paginated<ProductCard> & { q: string }>(
      `/api/search?q=${encodeURIComponent(q)}`,
      { signal }
    ),

  /** Current customer or null (never throws on 401). */
  me: async (): Promise<Me | null> => {
    try {
      const { user } = await getJson<{ user: Me }>("/api/auth/me");
      return user;
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return null;
      throw err;
    }
  },

  wishlist: {
    /** Returns items, or null when the customer is not logged in (401). */
    list: async (): Promise<ProductCard[] | null> => {
      try {
        const { items } = await getJson<{ items: ProductCard[] }>("/api/wishlist");
        return items;
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) return null;
        throw err;
      }
    },
    add: (productId: string) =>
      getJson<{ ok: true }>("/api/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      }),
    remove: (productId: string) =>
      getJson<{ ok: true }>(`/api/wishlist?productId=${encodeURIComponent(productId)}`, {
        method: "DELETE",
      }),
  },

  // ─── Auth ─────────────────────────────────────────────────────────────────

  auth: {
    register: (body: { name: string; email: string; phone?: string; password: string }) =>
      postJson<{ user: Me }>("/api/auth/register", body),

    login: (body: { email: string; password: string }) =>
      postJson<{ user: Me }>("/api/auth/login", body),

    logout: () =>
      request<{ ok: true }>("/api/auth/logout", { method: "POST" }),
  },

  // ─── Account (owner-scoped, requires auth) ────────────────────────────────

  account: {
    orders: {
      list: (params: { page?: number; pageSize?: number } = {}) => {
        const sp = new URLSearchParams();
        if (params.page) sp.set("page", String(params.page));
        if (params.pageSize) sp.set("pageSize", String(params.pageSize));
        const qs = sp.toString();
        return getJson<{
          items: AccountOrderSummary[];
          total: number;
          page: number;
          pageSize: number;
          totalPages: number;
        }>(`/api/account/orders${qs ? `?${qs}` : ""}`);
      },
      get: (orderNumber: string) =>
        getJson<{ order: AccountOrderDetail }>(`/api/account/orders/${orderNumber}`),
    },

    addresses: {
      list: () => getJson<{ addresses: AddressDTO[] }>("/api/account/addresses"),
      create: (body: { line1: string; city: string; phone: string; isDefault?: boolean }) =>
        postJson<{ address: AddressDTO }>("/api/account/addresses", body),
      update: (id: string, body: Partial<{ line1: string; city: string; phone: string; isDefault: boolean }>) =>
        postJson<{ address: AddressDTO }>(`/api/account/addresses/${id}`, body, "PATCH"),
      delete: (id: string) =>
        request<{ ok: true }>(`/api/account/addresses/${id}`, { method: "DELETE" }),
    },

    profile: {
      update: (body: { name: string; phone?: string | null }) =>
        postJson<{ user: Me }>("/api/account/profile", body, "PATCH"),
    },
  },

  // ─── Order confirmation (public, by non-guessable orderNumber) ────────────

  orderConfirmation: (orderNumber: string) =>
    getJson<{ order: Omit<AccountOrderDetail, "phone"> }>(`/api/orders/${orderNumber}`),

  // ─── Contact form (public) ─────────────────────────────────────────────────

  contact: {
    submit: (body: { name: string; email: string; phone?: string; message: string }) =>
      postJson<{ ok: true }>("/api/contact", body),
  },

  // ─── Payments config (public, secret-free) ─────────────────────────────────

  paymentsConfig: () =>
    getJson<{ providers: { JAZZCASH: boolean; EASYPAISA: boolean } }>("/api/config/payments"),
};

// ─── Account DTOs ─────────────────────────────────────────────────────────────

export interface AccountOrderSummary {
  id: string;
  orderNumber: string;
  status: string;
  total: number;
  subtotal: number;
  shipping: number;
  paymentMethod: string;
  createdAt: string;
  itemCount: number;
}

export interface AccountOrderDetail {
  id: string;
  orderNumber: string;
  status: string;
  total: number;
  subtotal: number;
  shipping: number;
  paymentMethod: string;
  phone: string;
  shippingAddr: ShippingAddr;
  trackingNumber: string | null;
  createdAt: string;
  items: { id: string; productId: string; title: string; price: number; qty: number }[];
}

export interface ShippingAddr {
  name: string;
  phone: string;
  city: string;
  line1: string;
  email?: string;
  notes?: string;
}

export interface AddressDTO {
  id: string;
  line1: string;
  city: string;
  phone: string;
  isDefault: boolean;
}
