import { z } from "zod";

/* ------------------------------------------------------------------ orders */

export const orderStatusEnum = z.enum([
  "PENDING",
  "CONFIRMED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
]);

export const updateOrderStatusSchema = z.object({
  status: orderStatusEnum,
});

export const setTrackingSchema = z.object({
  trackingNumber: z.string().trim().min(1, "Tracking number is required").max(120),
});

export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;
export type SetTrackingInput = z.infer<typeof setTrackingSchema>;

/* ---------------------------------------------------------------- products */

export const reorderImagesSchema = z.object({
  imageIds: z.array(z.string().min(1)).min(1, "At least one image id is required"),
});

export const assignProductsSchema = z.object({
  productIds: z.array(z.string().min(1)),
  mode: z.enum(["set", "add", "remove"]).default("set"),
});

export type ReorderImagesInput = z.infer<typeof reorderImagesSchema>;
export type AssignProductsInput = z.infer<typeof assignProductsSchema>;

/* ---------------------------------------------------------------- banners */

export const createBannerSchema = z.object({
  imageUrl: z.string().url("A valid image URL is required"),
  linkUrl: z.string().url().optional(),
  alt: z.string().max(300).optional(),
  position: z.number().int().min(0).default(0),
  active: z.boolean().default(true),
});
export const updateBannerSchema = createBannerSchema.partial();

export type CreateBannerInput = z.infer<typeof createBannerSchema>;
export type UpdateBannerInput = z.infer<typeof updateBannerSchema>;

/* ----------------------------------------------------------- announcements */

export const createAnnouncementSchema = z.object({
  text: z.string().trim().min(1, "Text is required").max(300),
  position: z.number().int().min(0).default(0),
  active: z.boolean().default(true),
});
export const updateAnnouncementSchema = createAnnouncementSchema.partial();

export type CreateAnnouncementInput = z.infer<typeof createAnnouncementSchema>;
export type UpdateAnnouncementInput = z.infer<typeof updateAnnouncementSchema>;

/* ------------------------------------------------------------------- pages */

export const createPageSchema = z.object({
  title: z.string().trim().min(1, "Title is required"),
  slug: z.string().trim().min(1).optional(),
  body: z.string().default(""), // sanitized in the service before storage
  metaTitle: z.string().optional(),
  metaDescription: z.string().optional(),
});
export const updatePageSchema = createPageSchema.partial();

export type CreatePageInput = z.infer<typeof createPageSchema>;
export type UpdatePageInput = z.infer<typeof updatePageSchema>;

/* --------------------------------------------------------------- CSV import */

/**
 * One row of the product import CSV. All fields arrive as strings from
 * papaparse; numeric/enum coercion + paisa conversion happens in the importer.
 */
export const importRowSchema = z.object({
  title: z.string().trim().min(1, "title is required"),
  slug: z.string().trim().optional().default(""),
  brand: z.string().trim().optional().default(""),
  price: z
    .string()
    .trim()
    .min(1, "price is required")
    .refine((v) => !Number.isNaN(Number(v)) && Number(v) >= 0, "price must be a non-negative number"),
  compareAtPrice: z
    .string()
    .trim()
    .optional()
    .default("")
    .refine((v) => v === "" || (!Number.isNaN(Number(v)) && Number(v) >= 0), "compareAtPrice must be a number"),
  sku: z.string().trim().optional().default(""),
  status: z
    .string()
    .trim()
    .optional()
    .default("ACTIVE")
    .refine(
      (v) => v === "" || ["ACTIVE", "DRAFT", "SOLD_OUT"].includes(v.toUpperCase()),
      "status must be ACTIVE, DRAFT or SOLD_OUT"
    ),
  category: z.string().trim().optional().default(""),
  imageUrls: z.string().trim().optional().default(""), // pipe-separated
  description: z.string().optional().default(""),
  metaTitle: z.string().optional().default(""),
  metaDescription: z.string().optional().default(""),
});

export type ImportRow = z.infer<typeof importRowSchema>;
