import type {
  Paginated,
  AdminProductRow,
  AdminProductDetail,
  AdminCollection,
  AdminBrand,
  AdminOrderRow,
  AdminOrderDetail,
  Banner,
  Announcement,
  PageRow,
  PageDetail,
  DashboardStats,
  ImportReport,
  UploadResult,
  OrderStatus,
} from "./types";

export class ApiError extends Error {
  status: number;
  fields?: Record<string, string[]>;
  constructor(status: number, message: string, fields?: Record<string, string[]>) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

/**
 * Core fetch wrapper. Always sends cookies, parses JSON, and throws ApiError on
 * non-2xx. On 401 it redirects to the login page (client-side interceptor).
 */
async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    credentials: "include",
    ...init,
    headers: {
      ...(init?.body && !(init.body instanceof FormData)
        ? { "Content-Type": "application/json" }
        : {}),
      ...init?.headers,
    },
  });

  if (res.status === 401) {
    // Session expired / not authenticated — bounce to login.
    if (typeof window !== "undefined" && !window.location.pathname.endsWith("/admin/login")) {
      const next = encodeURIComponent(window.location.pathname);
      window.location.href = `/admin/login?next=${next}`;
    }
    throw new ApiError(401, "Not authenticated");
  }

  let data: unknown = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    const body = (data ?? {}) as { error?: string; fields?: Record<string, string[]> };
    throw new ApiError(res.status, body.error || `Request failed (${res.status})`, body.fields);
  }
  return data as T;
}

const json = (body: unknown): RequestInit => ({ body: JSON.stringify(body) });

/* --------------------------------------------------------------- endpoints */

export const adminApi = {
  auth: {
    me: () => request<{ admin: { id: string; email: string; role: string } }>("/api/admin/auth/me"),
    login: (email: string, password: string) =>
      request<{ user: { id: string; email: string } }>("/api/admin/auth/login", {
        method: "POST",
        ...json({ email, password }),
      }),
    logout: () => request<{ ok: true }>("/api/admin/auth/logout", { method: "POST" }),
  },

  dashboard: () => request<DashboardStats>("/api/admin/dashboard"),

  products: {
    list: (params: Record<string, string | undefined>) =>
      request<Paginated<AdminProductRow>>(`/api/admin/products?${qs(params)}`),
    get: (id: string) => request<{ product: AdminProductDetail }>(`/api/admin/products/${id}`),
    create: (body: unknown) =>
      request<{ product: AdminProductDetail }>("/api/admin/products", { method: "POST", ...json(body) }),
    update: (id: string, body: unknown) =>
      request<{ product: AdminProductDetail }>(`/api/admin/products/${id}`, {
        method: "PATCH",
        ...json(body),
      }),
    remove: (id: string) =>
      request<{ ok: true }>(`/api/admin/products/${id}`, { method: "DELETE" }),
    reorderImages: (id: string, imageIds: string[]) =>
      request<{ ok: true }>(`/api/admin/products/${id}/images`, {
        method: "POST",
        ...json({ imageIds }),
      }),
    import: (file: File) => {
      const fd = new FormData();
      fd.append("file", file);
      return request<ImportReport>("/api/admin/products/import", { method: "POST", body: fd });
    },
    templateUrl: "/api/admin/products/import/template",
  },

  collections: {
    list: () => request<{ collections: AdminCollection[] }>("/api/admin/collections"),
    get: (id: string) => request<{ collection: AdminCollection }>(`/api/admin/collections/${id}`),
    create: (body: unknown) =>
      request<{ collection: AdminCollection }>("/api/admin/collections", { method: "POST", ...json(body) }),
    update: (id: string, body: unknown) =>
      request<{ collection: AdminCollection }>(`/api/admin/collections/${id}`, {
        method: "PATCH",
        ...json(body),
      }),
    remove: (id: string) =>
      request<{ ok: true }>(`/api/admin/collections/${id}`, { method: "DELETE" }),
    assignProducts: (id: string, productIds: string[], mode: "set" | "add" | "remove") =>
      request<{ ok: true; count: number }>(`/api/admin/collections/${id}/products`, {
        method: "POST",
        ...json({ productIds, mode }),
      }),
  },

  brands: {
    list: () => request<{ brands: AdminBrand[] }>("/api/admin/brands"),
    create: (body: unknown) =>
      request<{ brand: AdminBrand }>("/api/admin/brands", { method: "POST", ...json(body) }),
    update: (id: string, body: unknown) =>
      request<{ brand: AdminBrand }>(`/api/admin/brands/${id}`, { method: "PATCH", ...json(body) }),
    remove: (id: string) => request<{ ok: true }>(`/api/admin/brands/${id}`, { method: "DELETE" }),
  },

  orders: {
    list: (params: Record<string, string | undefined>) =>
      request<Paginated<AdminOrderRow>>(`/api/admin/orders?${qs(params)}`),
    get: (id: string) => request<{ order: AdminOrderDetail }>(`/api/admin/orders/${id}`),
    updateStatus: (id: string, status: OrderStatus) =>
      request<{ order: AdminOrderDetail }>(`/api/admin/orders/${id}`, {
        method: "PATCH",
        ...json({ status }),
      }),
    setTracking: (id: string, trackingNumber: string) =>
      request<{ order: AdminOrderDetail }>(`/api/admin/orders/${id}`, {
        method: "PATCH",
        ...json({ trackingNumber }),
      }),
  },

  banners: {
    list: () => request<{ banners: Banner[] }>("/api/admin/banners"),
    create: (body: unknown) =>
      request<{ banner: Banner }>("/api/admin/banners", { method: "POST", ...json(body) }),
    update: (id: string, body: unknown) =>
      request<{ banner: Banner }>(`/api/admin/banners/${id}`, { method: "PATCH", ...json(body) }),
    remove: (id: string) => request<{ ok: true }>(`/api/admin/banners/${id}`, { method: "DELETE" }),
  },

  announcements: {
    list: () => request<{ announcements: Announcement[] }>("/api/admin/announcements"),
    create: (body: unknown) =>
      request<{ announcement: Announcement }>("/api/admin/announcements", {
        method: "POST",
        ...json(body),
      }),
    update: (id: string, body: unknown) =>
      request<{ announcement: Announcement }>(`/api/admin/announcements/${id}`, {
        method: "PATCH",
        ...json(body),
      }),
    remove: (id: string) =>
      request<{ ok: true }>(`/api/admin/announcements/${id}`, { method: "DELETE" }),
  },

  pages: {
    list: () => request<{ pages: PageRow[] }>("/api/admin/pages"),
    get: (id: string) => request<{ page: PageDetail }>(`/api/admin/pages/${id}`),
    create: (body: unknown) =>
      request<{ page: PageDetail }>("/api/admin/pages", { method: "POST", ...json(body) }),
    update: (id: string, body: unknown) =>
      request<{ page: PageDetail }>(`/api/admin/pages/${id}`, { method: "PATCH", ...json(body) }),
    remove: (id: string) => request<{ ok: true }>(`/api/admin/pages/${id}`, { method: "DELETE" }),
  },

  upload: (file: File, folder?: string) => {
    const fd = new FormData();
    fd.append("file", file);
    if (folder) fd.append("folder", folder);
    return request<UploadResult>("/api/admin/upload", { method: "POST", body: fd });
  },
};

function qs(params: Record<string, string | undefined>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "") sp.set(k, v);
  }
  return sp.toString();
}
