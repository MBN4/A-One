import { z } from "zod";

const cartItemSchema = z.object({
  productId: z.string().min(1, "productId is required"),
  qty: z.number().int().min(1, "qty must be at least 1").max(999),
});

export const cartSyncSchema = z.object({
  items: z.array(cartItemSchema).max(100, "Too many items"),
});

export type CartItemInput = z.infer<typeof cartItemSchema>;
export type CartSyncInput = z.infer<typeof cartSyncSchema>;
