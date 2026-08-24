import { z } from "zod";

export const updateProfileSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  phone: z.string().trim().min(1).optional().nullable(),
});

export const createAddressSchema = z.object({
  line1: z.string().trim().min(1, "Address is required"),
  city: z.string().trim().min(1, "City is required"),
  phone: z.string().trim().min(1, "Phone is required"),
  isDefault: z.boolean().optional().default(false),
});

export const updateAddressSchema = z.object({
  line1: z.string().trim().min(1, "Address is required").optional(),
  city: z.string().trim().min(1, "City is required").optional(),
  phone: z.string().trim().min(1, "Phone is required").optional(),
  isDefault: z.boolean().optional(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type CreateAddressInput = z.infer<typeof createAddressSchema>;
export type UpdateAddressInput = z.infer<typeof updateAddressSchema>;
