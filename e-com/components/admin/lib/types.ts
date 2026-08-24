/** Shared DTO types mirroring the /api/admin/** JSON shapes (Step 5). */

export type ProductStatus = "ACTIVE" | "DRAFT" | "SOLD_OUT";
export type CollectionType = "BRAND" | "CATEGORY" | "CUSTOM";
export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED";

export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface AdminProductRow {
  id: string;
  slug: string;
  title: string;
  price: number;
  status: ProductStatus;
  sku: string | null;
  brand: { name: string } | null;
  image: string | null;
  updatedAt: string;
}

export interface ProductImage {
  id: string;
  url: string;
  alt: string | null;
  position: number;
}

export interface AdminProductDetail {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  price: number;
  compareAtPrice: number | null;
  sku: string | null;
  status: ProductStatus;
  metaTitle: string | null;
  metaDescription: string | null;
  brandId: string | null;
  brand: { id: string; name: string; slug: string } | null;
  images: ProductImage[];
  variants: { id: string; title: string; price: number; sku: string | null; stock: number }[];
  collections: { collectionId: string }[];
}

export interface AdminCollection {
  id: string;
  slug: string;
  title: string;
  type: CollectionType;
  imageUrl: string | null;
  description?: string | null;
  metaTitle?: string | null;
  metaDescription?: string | null;
  _count?: { products: number };
}

export interface AdminBrand {
  id: string;
  slug: string;
  name: string;
  logoUrl: string | null;
  description?: string | null;
  metaTitle?: string | null;
  metaDescription?: string | null;
  _count?: { products: number };
}

export interface AdminOrderRow {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  total: number;
  phone: string;
  itemCount: number;
  createdAt: string;
}

export interface AdminOrderDetail {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  subtotal: number;
  shipping: number;
  total: number;
  paymentMethod: string;
  phone: string;
  trackingNumber: string | null;
  shippingAddr: { name?: string; phone?: string; city?: string; line1?: string } | null;
  createdAt: string;
  customer: { id: string; name: string; email: string } | null;
  items: { id: string; productId: string; title: string; price: number; qty: number }[];
}

export interface Banner {
  id: string;
  imageUrl: string;
  linkUrl: string | null;
  alt: string | null;
  position: number;
  active: boolean;
}

export interface Announcement {
  id: string;
  text: string;
  position: number;
  active: boolean;
}

export interface PageRow {
  id: string;
  slug: string;
  title: string;
  updatedAt: string;
}

export interface PageDetail extends PageRow {
  body: string;
  metaTitle: string | null;
  metaDescription: string | null;
}

export interface DashboardStats {
  totalOrders: number;
  revenueThisMonth: number;
  pendingCount: number;
  lowStockCount: number;
  recentOrders: {
    id: string;
    orderNumber: string;
    status: OrderStatus;
    total: number;
    createdAt: string;
  }[];
}

export interface ImportReport {
  imported: number;
  updated: number;
  failed: { row: number; reason: string }[];
  totalRows: number;
}

export interface UploadResult {
  url: string;
  publicId: string;
}
