import { v2 as cloudinary } from "cloudinary";
import { HttpError } from "./httpError";

/**
 * Cloudinary wrapper. Secrets live only on the server (env) — never exposed to
 * the client; all uploads go through the admin route.
 */

let configured = false;
function ensureConfigured() {
  if (configured) return;
  const cloud_name = process.env.CLOUDINARY_CLOUD_NAME;
  const api_key = process.env.CLOUDINARY_API_KEY;
  const api_secret = process.env.CLOUDINARY_API_SECRET;
  if (!cloud_name || !api_key || !api_secret) {
    throw new HttpError(500, "Image upload is not configured (missing Cloudinary env vars)");
  }
  cloudinary.config({ cloud_name, api_key, api_secret, secure: true });
  configured = true;
}

export interface UploadResult {
  url: string;
  publicId: string;
}

/** Allowed image MIME types + max size for uploads. */
export const ALLOWED_IMAGE_MIME = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Upload an image buffer. Auto-transforms to a reasonable max width and
 * converts to WebP for optimized CDN delivery to the storefront.
 */
export async function uploadImage(buffer: Buffer, folder: string): Promise<UploadResult> {
  ensureConfigured();
  return new Promise<UploadResult>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "image",
        // Optimize once at upload: cap width, auto quality, deliver WebP.
        transformation: [
          { width: 1600, crop: "limit" },
          { quality: "auto" },
          { fetch_format: "webp" },
        ],
        format: "webp",
      },
      (error, result) => {
        if (error || !result) {
          reject(new HttpError(502, `Image upload failed: ${error?.message ?? "unknown error"}`));
          return;
        }
        resolve({ url: result.secure_url, publicId: result.public_id });
      }
    );
    stream.end(buffer);
  });
}

/** Delete an image by its Cloudinary public id. Best-effort. */
export async function deleteImage(publicId: string): Promise<void> {
  ensureConfigured();
  await cloudinary.uploader.destroy(publicId, { resource_type: "image" });
}
