import { v2 as cloudinary } from "cloudinary";

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

function configureCloudinary() {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

export interface UploadedImageResult {
  publicId: string;
  deliveryType: "authenticated";
  width: number;
  height: number;
}

export interface CloudinaryDeleteResult {
  ok: boolean;
  publicId: string;
  result?: string;
  error?: string;
}

/**
 * Uploads a user photograph or try-on preview using Cloudinary `type: "authenticated"`.
 * Authenticated assets cannot be fetched via ordinary unauthenticated public URLs;
 * access requires server-generated short-lived signed URLs after ownership verification.
 */
export async function uploadUserImage(
  buffer: Buffer,
  userId: string,
  subfolder: "selfies" | "tryons" = "selfies"
): Promise<UploadedImageResult> {
  if (!isCloudinaryConfigured()) {
    throw new Error("Cloudinary environment variables are not configured.");
  }
  configureCloudinary();

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: `stylesense/${userId}/${subfolder}`,
        resource_type: "image",
        type: "authenticated",
        access_mode: "authenticated",
        transformation: [{ width: 1280, crop: "limit", quality: "auto:good" }],
      },
      (error, result) => {
        if (error || !result) {
          return reject(error ?? new Error("Cloudinary upload failed."));
        }
        resolve({
          publicId: result.public_id,
          deliveryType: "authenticated",
          width: result.width,
          height: result.height,
        });
      }
    );
    stream.end(buffer);
  });
}

/**
 * Generates a short-lived signed Cloudinary download URL (default 300s TTL) on the server.
 * Never expose permanent public URLs for personal photographs.
 */
export function generateShortLivedPrivateImageUrl(
  publicId: string,
  ttlSeconds = 300
): string {
  if (!isCloudinaryConfigured()) {
    throw new Error("Cloudinary environment variables are not configured.");
  }
  configureCloudinary();
  const expiresAt = Math.floor(Date.now() / 1000) + ttlSeconds;
  return cloudinary.utils.private_download_url(publicId, "jpg", {
    resource_type: "image",
    type: "authenticated",
    expires_at: expiresAt,
  });
}

/**
 * Deletes a Cloudinary asset and returns an explicit success/failure result.
 * Does NOT suppress errors or claim success when Cloudinary returns a failure.
 */
export async function deleteCloudinaryImage(
  publicId: string | undefined | null
): Promise<CloudinaryDeleteResult> {
  if (!publicId || publicId === "ephemeral") {
    return { ok: true, publicId: publicId || "", result: "skipped_ephemeral" };
  }
  if (!isCloudinaryConfigured()) {
    return {
      ok: false,
      publicId,
      error: "Cloudinary credentials are not configured on the server.",
    };
  }
  configureCloudinary();

  try {
    const res = (await cloudinary.uploader.destroy(publicId, {
      resource_type: "image",
      type: "authenticated",
      invalidate: true,
    })) as { result?: string };

    if (res?.result === "ok") {
      return { ok: true, publicId, result: "ok" };
    }

    // If not found under authenticated, check legacy upload type before treating as deleted
    if (res?.result === "not found") {
      const legacy = (await cloudinary.uploader.destroy(publicId, {
        resource_type: "image",
        type: "upload",
        invalidate: true,
      })) as { result?: string };

      if (legacy?.result === "ok" || legacy?.result === "not found") {
        return { ok: true, publicId, result: legacy.result };
      }
      return {
        ok: false,
        publicId,
        result: legacy?.result,
        error: `Unexpected Cloudinary destroy response: ${legacy?.result ?? "unknown"}`,
      };
    }

    return {
      ok: false,
      publicId,
      result: res?.result,
      error: `Cloudinary destroy failed with status: ${res?.result ?? "unknown"}`,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown Cloudinary deletion error";
    console.error("Cloudinary image deletion failed:", message);
    return { ok: false, publicId, error: message };
  }
}

/**
 * Helper to build the authenticated owner-checked proxy path for UI rendering.
 */
export function buildPrivateImageRoute(
  kind: "session" | "tryon",
  id: string,
  publicId: string | undefined | null
): string | null {
  if (!publicId || publicId === "ephemeral") return null;
  return `/api/images/${kind}/${encodeURIComponent(id)}`;
}

/**
 * Verifies that the authenticated user owns the requested image record.
 */
export function canAccessPrivateImage(
  recordOwnerUserId: { toString(): string } | string | null | undefined,
  authenticatedUserId: string | null | undefined
): boolean {
  if (!recordOwnerUserId || !authenticatedUserId) return false;
  return recordOwnerUserId.toString() === authenticatedUserId;
}
