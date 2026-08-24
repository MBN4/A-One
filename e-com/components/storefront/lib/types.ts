/**
 * Storefront DTOs — mirror the shapes returned by the PUBLIC `/api/**`
 * endpoints (Step 4). The storefront NEVER imports Prisma or /server code;
 * these types describe the JSON it consumes over HTTP.
 */

export interface ProductCard {
  id: string;
  slug: string;
  title: string;
  price: number; // paisa
  compareAtPrice: number | null; // paisa
  status: string;
  brand: { slug: string; name: string } | null;
  image: { url: string; alt: string | null } | null;
  /** Second image (if any) used for the hover-swap effect. */
  hoverImage: { url: string; alt: string | null } | null;
}

export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface Collection {
  id: string;
  slug: string;
  title: string;
  type: string;
  imageUrl: string | null;
  description: string | null;
}

export interface GroupedCollections {
  category: Collection[];
  brand: Collection[];
  custom: Collection[];
}

export interface Brand {
  id: string;
  slug: string;
  name: string;
  logoUrl: string | null;
}

export interface Announcement {
  id: string;
  text: string;
  position: number;
}

export interface Banner {
  id: string;
  imageUrl: string;
  linkUrl: string | null;
  alt: string | null;
  position: number;
}

export interface Me {
  id: string;
  name: string;
  email: string;
}

/** Server-authoritative cart line (mirrors `CartSyncResult` from `/api/cart`). */
export interface CartLine {
  productId: string;
  slug: string;
  title: string;
  qty: number;
  price: number; // paisa — from the DB, never the client
  lineTotal: number; // paisa
  image: { url: string; alt: string | null } | null;
}

export interface CartUnavailable {
  productId: string;
  reason: "not_found" | "unavailable";
}

export interface CartSyncResult {
  items: CartLine[];
  unavailable: CartUnavailable[];
  subtotal: number; // paisa
  shipping: number; // paisa
  total: number; // paisa
}
