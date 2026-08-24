import { z } from "zod";

export const productStatusEnum = z.enum(["ACTIVE", "DRAFT", "SOLD_OUT"]);

const productImageSchema = z.object({
  url: z.string().url("Image url must be valid"),
  alt: z.string().optional(),
  position: z.number().int().min(0).optional(),
});

export const createProductSchema = z.object({
  title: z.string().trim().min(1, "Title is required"),
  slug: z.string().trim().min(1).optional(),
  description: z.string().optional(),
  price: z.number().int("Price must be an integer (paisa)").min(0, "Price must be >= 0"),
  compareAtPrice: z.number().int().min(0).optional(),
  sku: z.string().trim().optional(),
  status: productStatusEnum.default("ACTIVE"),
  brandId: z.string().optional(),
  images: z.array(productImageSchema).optional().default([]),
  collectionIds: z.array(z.string()).optional().default([]),
  metaTitle: z.string().optional(),
  metaDescription: z.string().optional(),
});

export const updateProductSchema = createProductSchema.partial();

export type ProductImageInput = z.infer<typeof productImageSchema>;
export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
