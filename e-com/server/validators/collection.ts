import { z } from "zod";

export const collectionTypeEnum = z.enum(["BRAND", "CATEGORY", "CUSTOM"]);

export const createCollectionSchema = z.object({
  title: z.string().trim().min(1, "Title is required"),
  slug: z.string().trim().min(1).optional(),
  type: collectionTypeEnum,
  imageUrl: z.string().url().optional(),
  description: z.string().optional(),
  metaTitle: z.string().optional(),
  metaDescription: z.string().optional(),
});

export const updateCollectionSchema = createCollectionSchema.partial();

export type CreateCollectionInput = z.infer<typeof createCollectionSchema>;
export type UpdateCollectionInput = z.infer<typeof updateCollectionSchema>;
