import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { uploadUserImage, buildPrivateImageRoute } from "@/lib/cloudinary";
import { getActiveSessionConsent, hasActiveExternalTryOnConsent, hasActiveStorageConsent } from "@/lib/consent";
import { getActiveTryOnProvider, TryOnProviderError } from "@/lib/tryon-provider";
import {
  consumeAtomicDailyQuota,
  DAILY_TRYON_LIMIT,
  DAILY_COLOR_PREVIEW_SAVE_LIMIT,
} from "@/lib/rate-limit";
import {
  MAX_BASE64_IMAGE_CHARS,
  decodeAndValidateBase64Image,
  hasValidImageMagicBytes,
  getImageDimensionsFromBuffer,
} from "@/lib/validators";
import { AnalysisSession, Style, TryOnJob } from "@/models";

export const runtime = "nodejs";
export const maxDuration = 30;

const TryOnRequestSchema = z.object({
  sessionId: z.string().min(1),
  styleId: z.string().optional(),
  tryOnType: z.enum(["hair_color", "hairstyle", "beard"]),
  targetColorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  intensity: z.number().min(0.1).max(1).optional(),
  renderedImageBase64: z.string().max(MAX_BASE64_IMAGE_CHARS).optional(),
  resizedImageBase64: z.string().max(MAX_BASE64_IMAGE_CHARS).optional(),
  width: z.number().int().min(128).max(512).optional(),
  height: z.number().int().min(128).max(512).optional(),
});

export async function POST(req: Request) {
  try {
    const authUser = await getCurrentUser();
    if (!authUser) {
      return NextResponse.json({ error: "Please log in.", code: "UNAUTHORIZED" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = TryOnRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid try-on request.", code: "VALIDATION_ERROR" },
        { status: 400 }
      );
    }

    const { sessionId, styleId, tryOnType } = parsed.data;
    if (!mongoose.Types.ObjectId.isValid(sessionId)) {
      return NextResponse.json({ error: "Invalid sessionId.", code: "VALIDATION_ERROR" }, { status: 400 });
    }

    await connectDB();

    const [sessionDoc, consentDoc] = await Promise.all([
      AnalysisSession.findOne({ _id: sessionId, userId: authUser.id }).lean(),
      getActiveSessionConsent(authUser.id, sessionId),
    ]);

    if (!sessionDoc) {
      return NextResponse.json({ error: "Analysis session not found.", code: "NOT_FOUND" }, { status: 404 });
    }

    // Mode A: Save deterministic browser MediaPipe hair-colour mask preview
    // Uses its own dedicated daily upload quota (separate from experimental generative AI quota).
    if (tryOnType === "hair_color") {
      if (!hasActiveStorageConsent(consentDoc)) {
        return NextResponse.json(
          {
            error: "Active image-storage consent is required to save colour previews to cloud storage.",
            code: "STORAGE_CONSENT_REQUIRED",
          },
          { status: 403 }
        );
      }

      if (!parsed.data.renderedImageBase64) {
        return NextResponse.json(
          { error: "Rendered colour preview image is required.", code: "VALIDATION_ERROR" },
          { status: 400 }
        );
      }

      const decoded = decodeAndValidateBase64Image(parsed.data.renderedImageBase64);
      if (!decoded.ok) {
        return NextResponse.json({ error: decoded.error, code: "INVALID_IMAGE_DATA" }, { status: 400 });
      }

      const colorQuota = await consumeAtomicDailyQuota(
        authUser.id,
        "color_preview",
        DAILY_COLOR_PREVIEW_SAVE_LIMIT
      );
      if (!colorQuota.allowed) {
        return NextResponse.json(
          {
            error:
              colorQuota.code === "QUOTA_UNAVAILABLE"
                ? "Daily quota service is temporarily unavailable. Cloud saving was blocked for safety."
                : `Daily saved hair-colour preview limit (${DAILY_COLOR_PREVIEW_SAVE_LIMIT}/day) reached. You can still preview and download locally in your browser.`,
            code: colorQuota.code,
          },
          { status: colorQuota.code === "QUOTA_UNAVAILABLE" ? 503 : 429 }
        );
      }

      const uploaded = await uploadUserImage(decoded.buffer, authUser.id, "tryons");

      const job = await TryOnJob.create({
        userId: authUser.id,
        sessionId: sessionDoc._id,
        tryOnType: "hair_color",
        parameters: {
          targetColorHex: parsed.data.targetColorHex,
          intensity: parsed.data.intensity,
        },
        status: "completed",
        resultImageUrl: "pending",
        resultImagePublicId: uploaded.publicId,
        provider: "mediapipe-mask-recolor",
        latencyMs: 0,
      });

      const privateRoute = buildPrivateImageRoute("tryon", job._id.toString(), uploaded.publicId);
      job.resultImageUrl = privateRoute || "";
      await job.save();

      return NextResponse.json(
        {
          tryOnId: job._id.toString(),
          status: "completed",
          provider: job.provider,
          resultImageUrl: privateRoute,
          latencyMs: 0,
          disclaimer:
            "Browser hair-colour tinting preview only — this is not a 3D haircut transformation.",
        },
        { status: 201 }
      );
    }

    // Mode B: Experimental Generative Editing (Cloudflare FLUX.2 Klein 4B — disabled by default)
    // Enforce verified external processing consent BEFORE calling any external provider
    if (!hasActiveExternalTryOnConsent(consentDoc)) {
      return NextResponse.json(
        {
          error:
            "Active external generative preview consent for this analysis session is absent or has been withdrawn.",
          code: "EXTERNAL_CONSENT_REQUIRED",
        },
        { status: 403 }
      );
    }

    const provider = getActiveTryOnProvider();
    if (!provider.isConfigured()) {
      return NextResponse.json(
        {
          error:
            "Experimental generative hairstyle/beard try-on (FLUX.2 Klein 4B) is disabled or not configured on this server. Instant browser hair-colour preview remains available.",
          code: "TRYON_DISABLED",
        },
        { status: 503 }
      );
    }

    if (!parsed.data.resizedImageBase64) {
      return NextResponse.json(
        { error: "A resized portrait (<= 512px) is required for experimental generative preview.", code: "VALIDATION_ERROR" },
        { status: 400 }
      );
    }

    const decodedInput = decodeAndValidateBase64Image(parsed.data.resizedImageBase64);
    if (!decodedInput.ok) {
      return NextResponse.json({ error: decodedInput.error, code: "INVALID_IMAGE_DATA" }, { status: 400 });
    }

    // Atomic daily try-on quota enforcement (prevents concurrent bypass)
    const quota = await consumeAtomicDailyQuota(authUser.id, "tryon", DAILY_TRYON_LIMIT);
    if (!quota.allowed) {
      return NextResponse.json(
        {
          error:
            quota.code === "QUOTA_UNAVAILABLE"
              ? "Daily quota service is temporarily unavailable. External preview was blocked for safety."
              : `Daily virtual try-on limit (${DAILY_TRYON_LIMIT}/day) reached. Instant hair-colour preview remains available.`,
          code: quota.code,
        },
        { status: quota.code === "QUOTA_UNAVAILABLE" ? 503 : 429 }
      );
    }

    let promptHint =
      tryOnType === "beard" ? "neat sculpted short boxed beard" : "modern textured haircut";
    let resolvedStyleId: mongoose.Types.ObjectId | undefined;

    if (styleId && mongoose.Types.ObjectId.isValid(styleId)) {
      const styleDoc = await Style.findById(styleId).lean();
      if (styleDoc) {
        promptHint = styleDoc.inpaintingPromptHint;
        resolvedStyleId = styleDoc._id;
      }
    }

    const mimeType = parsed.data.resizedImageBase64.startsWith("data:image/png")
      ? "image/png"
      : "image/jpeg";

    const result = await provider.generateEdit({
      imageBuffer: decodedInput.buffer,
      mimeType,
      prompt: promptHint,
      width: Math.min(512, decodedInput.width),
      height: Math.min(512, decodedInput.height),
    });

    // Validate generated output is an actual image before storing
    if (!hasValidImageMagicBytes(result.imageBuffer) || !getImageDimensionsFromBuffer(result.imageBuffer)) {
      return NextResponse.json(
        {
          error: "External provider returned invalid or corrupted image bytes.",
          code: "INVALID_PROVIDER_OUTPUT",
        },
        { status: 502 }
      );
    }

    const allowStorage = hasActiveStorageConsent(consentDoc);
    const uploaded = allowStorage
      ? await uploadUserImage(result.imageBuffer, authUser.id, "tryons")
      : { publicId: "ephemeral" };

    const job = await TryOnJob.create({
      userId: authUser.id,
      sessionId: sessionDoc._id,
      analysisId: sessionDoc._id,
      styleId: resolvedStyleId,
      hairstyleId: resolvedStyleId,
      hairstyleName: promptHint,
      tryOnType,
      parameters: { promptHint },
      prompt: promptHint,
      modelUsed: result.modelUsed,
      quotaConsumed: true,
      status: "completed",
      resultImageUrl: "ephemeral://not-stored",
      resultImagePublicId: uploaded.publicId,
      provider: result.providerName,
      latencyMs: result.latencyMs,
    });

    const privateRoute = buildPrivateImageRoute("tryon", job._id.toString(), uploaded.publicId);
    if (privateRoute) {
      job.resultImageUrl = privateRoute;
      await job.save();
    }

    const inlineDataUrl = `data:image/jpeg;base64,${result.imageBuffer.toString("base64")}`;

    return NextResponse.json(
      {
        tryOnId: job._id.toString(),
        status: "completed",
        provider: job.provider,
        resultImageUrl: privateRoute || inlineDataUrl,
        stored: allowStorage,
        latencyMs: job.latencyMs,
        disclaimer:
          "Experimental AI preview — identity preservation is best-effort and actual barber/salon results will vary.",
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof TryOnProviderError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    console.error("POST /api/tryon error:", err);
    return NextResponse.json(
      { error: "Virtual try-on failed. Please try again.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
