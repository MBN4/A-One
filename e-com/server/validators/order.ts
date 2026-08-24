import { z } from "zod";

export const paymentMethodEnum = z.enum(["COD", "JAZZCASH", "EASYPAISA"]);

const orderItemSchema = z.object({
  productId: z.string().min(1, "productId is required"),
  qty: z.number().int().min(1, "qty must be at least 1"),
});

const shippingAddressSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  phone: z.string().trim().min(1, "Phone is required"),
  city: z.string().trim().min(1, "City is required"),
  line1: z.string().trim().min(1, "Address line is required"),
  /** Optional — for order update emails. Not required for COD. */
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("A valid email is required")
    .optional()
    .or(z.literal("").transform(() => undefined)),
  /** Optional customer notes for the order. */
  notes: z.string().trim().max(500, "Notes must be under 500 characters").optional(),
});

export const createOrderSchema = z.object({
  items: z.array(orderItemSchema).min(1, "At least one item is required"),
  shipping: shippingAddressSchema,
  paymentMethod: paymentMethodEnum,
});

export type OrderItemInput = z.infer<typeof orderItemSchema>;
export type ShippingAddressInput = z.infer<typeof shippingAddressSchema>;
export type CreateOrderInput = z.infer<typeof createOrderSchema>;
