import type { NextRequest } from "next/server";
import { requireAdmin } from "@/server/services/auth/adminAuth";
import { rateLimit } from "@/server/utils/rateLimit";
import { HttpError, tooManyRequests } from "@/server/utils/httpError";
import {
  uploadImage,
  ALLOWED_IMAGE_MIME,
  MAX_IMAGE_BYTES,
  type UploadResult,
} from "@/server/utils/upload";

export interface IncomingFile {
  buffer: Buffer;
  mime: string;
  size: number;
}

/**
 * Validate + upload a single admin image. Enforces admin auth, a per-admin
 * rate limit (20/min), allowed MIME types, and a 5 MB size cap before the file
 * ever reaches Cloudinary.
 */
export async function uploadAdminImage(
  req: NextRequest,
  file: IncomingFile,
  folder = "skinstore/products"
): Promise<UploadResult> {
  const admin = await requireAdmin(req);

  const rl = await rateLimit(`admin-upload:${admin.id}`, 20, 60);
  if (!rl.allowed) throw tooManyRequests("Upload rate limit exceeded, try again shortly");

  if (!file || file.size === 0) throw new HttpError(422, "No file provided");
  if (!(ALLOWED_IMAGE_MIME as readonly string[]).includes(file.mime)) {
    throw new HttpError(415, `Unsupported image type "${file.mime}". Allowed: JPEG, PNG, WebP`);
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new HttpError(413, `Image exceeds the ${MAX_IMAGE_BYTES / (1024 * 1024)}MB limit`);
  }

  return uploadImage(file.buffer, folder);
}
