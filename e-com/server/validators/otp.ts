import { z } from "zod";

export const requestOtpSchema = z.object({
  phone: z.string().trim().min(7, "A valid phone number is required").max(20),
});

export const verifyOtpSchema = z.object({
  phone: z.string().trim().min(7, "A valid phone number is required").max(20),
  code: z.string().trim().length(6, "Code must be 6 digits"),
});

export type RequestOtpInput = z.infer<typeof requestOtpSchema>;
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;
