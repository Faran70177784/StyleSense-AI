import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { uploadUserImage, buildPrivateImageRoute } from "@/lib/cloudinary";
import { hasActiveProcessingConsent, hasActiveStorageConsent } from "@/lib/consent";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_UPLOAD_BYTES,
  MIN_IMAGE_DIMENSION,
  hasValidImageMagicBytes,
  getImageDimensionsFromBuffer,
} from "@/lib/validators";
import { AnalysisSession } from "@/models/AnalysisSession";
import { ConsentRecord } from "@/models/ConsentRecord";

export const runtime = "nodejs";

/**
 * POST /api/uploads
 * Enforces server-persisted granular consent:
 * - Requires a valid `consentId` owned by the authenticated user with active `processForAnalysis`.
 * - Storage in Cloudinary happens ONLY if the persisted ConsentRecord has `storeImageForHistory === true`
 *   (defaults to false; client-supplied `storeImage` flags alone are never trusted).
 * - Uses Cloudinary `type: "authenticated"` and never returns permanent public Cloudinary URLs.
 */
export async function POST(req: Request) {
  try {
    const authUser = await getCurrentUser();
    if (!authUser) {
      return NextResponse.json({ error: "Please log in.", code: "UNAUTHORIZED" }, { status: 401 });
    }

    const formData = await req.formData();
    const consentId = formData.get("consentId");
    const file = formData.get("file");

    if (typeof consentId !== "string" || !mongoose.Types.ObjectId.isValid(consentId)) {
      return NextResponse.json(
        {
          error: "A server-persisted consent record (consentId) is required before uploading.",
          code: "CONSENT_REQUIRED",
        },
        { status: 403 }
      );
    }

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please select an image file to upload.", code: "FILE_REQUIRED" },
        { status: 400 }
      );
    }

    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        {
          error: "Unsupported file type. Please upload a JPG, PNG, or WebP image.",
          code: "INVALID_FILE_TYPE",
        },
        { status: 400 }
      );
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "Image exceeds the 4 MB limit. Please choose a smaller photo.", code: "FILE_TOO_LARGE" },
        { status: 413 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (!hasValidImageMagicBytes(buffer)) {
      return NextResponse.json(
        { error: "The uploaded file is corrupted or not a valid JPG, PNG, or WebP image.", code: "INVALID_IMAGE_DATA" },
        { status: 400 }
      );
    }

    const dims = getImageDimensionsFromBuffer(buffer);
    if (!dims) {
      return NextResponse.json(
        { error: "The image file appears corrupted or unreadable. Please try another photo.", code: "CORRUPTED_IMAGE" },
        { status: 400 }
      );
    }

    if (dims.width < MIN_IMAGE_DIMENSION || dims.height < MIN_IMAGE_DIMENSION) {
      return NextResponse.json(
        {
          error: `Image dimensions (${dims.width}×${dims.height}) are too small. Please upload a photo at least ${MIN_IMAGE_DIMENSION}×${MIN_IMAGE_DIMENSION} pixels.`,
          code: "IMAGE_TOO_SMALL",
        },
        { status: 400 }
      );
    }

    await connectDB();

    const consentDoc = await ConsentRecord.findOne({
      _id: consentId,
      userId: authUser.id,
    });

    if (!hasActiveProcessingConsent(consentDoc)) {
      return NextResponse.json(
        {
          error: "Active photo-processing consent was not found or has been withdrawn.",
          code: "CONSENT_REQUIRED",
        },
        { status: 403 }
      );
    }

    const allowStorage = hasActiveStorageConsent(consentDoc);

    const uploaded = allowStorage
      ? await uploadUserImage(buffer, authUser.id, "selfies")
      : { publicId: "ephemeral", width: dims.width, height: dims.height };

    const sessionDoc = await AnalysisSession.create({
      userId: authUser.id,
      sourceImageUrl: "ephemeral://not-stored",
      sourceImagePublicId: uploaded.publicId,
      status: "uploaded",
    });

    const privateRoute = buildPrivateImageRoute(
      "session",
      sessionDoc._id.toString(),
      uploaded.publicId
    );
    if (privateRoute) {
      sessionDoc.sourceImageUrl = privateRoute;
      await sessionDoc.save();
    }

    // Bind the persisted consent record to this newly created analysis session
    consentDoc!.sessionId = sessionDoc._id;
    await consentDoc!.save();

    return NextResponse.json(
      {
        sessionId: sessionDoc._id.toString(),
        imageUrl: privateRoute,
        stored: allowStorage,
        width: uploaded.width,
        height: uploaded.height,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/uploads error:", err);
    return NextResponse.json(
      {
        error: "Image upload failed. Verify storage configuration and try again.",
        code: "UPLOAD_FAILED",
      },
      { status: 500 }
    );
  }
}
