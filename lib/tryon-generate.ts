import mongoose from "mongoose";
import { buildPrivateImageRoute, uploadUserImage } from "@/lib/cloudinary";
import {
  getActiveSessionConsent,
  hasActiveExternalTryOnConsent,
  hasActiveStorageConsent,
  type ConsentFlags,
} from "@/lib/consent";
import { connectDB } from "@/lib/db";
import { buildIdentityPreservingTryOnPrompt, generateIdentityTryOnPreview } from "@/lib/ai";
import { consumeAtomicDailyQuota, DAILY_EXPERIMENTAL_TRYON_LIMIT, type AtomicQuotaResult } from "@/lib/rate-limit";
import {
  getActiveTryOnProvider,
  getTryOnCapabilities,
  TryOnProviderError,
  type TryOnProvider,
} from "@/lib/tryon-provider";
import {
  decodeAndValidateBase64Image,
  getImageDimensionsFromBuffer,
  hasValidImageMagicBytes,
  TryOnGenerateSchema,
} from "@/lib/validators";
import { AnalysisSession, FaceAnalysis, HairAnalysis, Style, TryOnJob } from "@/models";

export interface TryOnGenerateResponse {
  status: number;
  body: Record<string, unknown>;
}

export interface TryOnGenerateDeps {
  getUser: () => Promise<{ id: string } | null>;
  ensureDb: () => Promise<void>;
  findOwnedSession: (analysisId: string, userId: string) => Promise<{
    _id: string;
    sourceImagePublicId?: string;
    confirmedFaceShape?: string;
  } | null>;
  getConsent: (userId: string, analysisId: string) => Promise<ConsentFlags | null>;
  findStyleByIdOrSlug: (idOrSlug: string) => Promise<{
    _id: string;
    name: string;
    category: string;
    barberSpec: {
      topStyle: string;
      topLength: string;
      sideStyle: string;
      fadeType: string;
      backStyle: string;
      beardDetails?: string;
    };
  } | null>;
  findSessionTraits: (analysisId: string, userId: string) => Promise<{
    faceShape?: string;
    hairTexture?: string;
    hairDensity?: string;
    currentColor?: string;
  }>;
  consumeQuota: (userId: string) => Promise<AtomicQuotaResult>;
  getProvider: () => TryOnProvider;
  storeTryOnImage: (
    userId: string,
    imageBuffer: Buffer
  ) => Promise<{ publicId: string }>;
  persistTryOnJob: (data: {
    userId: string;
    analysisId: string;
    hairstyleId: string;
    hairstyleName: string;
    beardId?: string;
    beardName: string;
    lookSlot?: "A" | "B";
    targetColorName?: string;
    customNotes?: string;
    baseImageUrl: string;
    prompt: string;
    provider: string;
    modelUsed: string;
    publicId: string;
    latencyMs: number;
  }) => Promise<{ id: string; privateRoute: string | null }>;
}

function defaultDeps(): TryOnGenerateDeps {
  return {
    getUser: async () => {
      const { getCurrentUser } = await import("@/lib/auth");
      const u = await getCurrentUser();
      return u ? { id: u.id } : null;
    },
    ensureDb: async () => {
      await connectDB();
    },
    findOwnedSession: async (analysisId, userId) => {
      if (!mongoose.Types.ObjectId.isValid(analysisId)) return null;
      const doc = await AnalysisSession.findOne({ _id: analysisId, userId })
        .select("_id sourceImagePublicId confirmedFaceShape")
        .lean();
      if (!doc) return null;
      return {
        _id: doc._id.toString(),
        sourceImagePublicId: doc.sourceImagePublicId,
        confirmedFaceShape: doc.confirmedFaceShape,
      };
    },
    getConsent: (userId, analysisId) => getActiveSessionConsent(userId, analysisId),
    findStyleByIdOrSlug: async (idOrSlug) => {
      const query = mongoose.Types.ObjectId.isValid(idOrSlug)
        ? { _id: idOrSlug }
        : { slug: idOrSlug.toLowerCase() };
      const doc = await Style.findOne(query).lean();
      if (!doc) return null;
      return {
        _id: doc._id.toString(),
        name: doc.name,
        category: doc.category,
        barberSpec: doc.barberSpec,
      };
    },
    findSessionTraits: async (analysisId, userId) => {
      const [face, hair, session] = await Promise.all([
        FaceAnalysis.findOne({ sessionId: analysisId, userId }).lean(),
        HairAnalysis.findOne({ sessionId: analysisId, userId }).lean(),
        AnalysisSession.findOne({ _id: analysisId, userId }).select("confirmedFaceShape").lean(),
      ]);
      const traits = hair?.userConfirmed ?? hair?.aiEstimates;
      return {
        faceShape:
          session?.confirmedFaceShape || face?.userCorrectedFaceShape || face?.estimatedFaceShape,
        hairTexture: traits?.hairTexture,
        hairDensity: traits?.hairDensity,
        currentColor: hair?.aiEstimates?.currentColor,
      };
    },
    consumeQuota: (userId) =>
      consumeAtomicDailyQuota(userId, "tryon", DAILY_EXPERIMENTAL_TRYON_LIMIT),
    getProvider: () => getActiveTryOnProvider(),
    storeTryOnImage: (userId, imageBuffer) => uploadUserImage(imageBuffer, userId, "tryons"),
    persistTryOnJob: async (data) => {
      const job = await TryOnJob.create({
        userId: data.userId,
        sessionId: data.analysisId,
        analysisId: data.analysisId,
        styleId: data.hairstyleId,
        hairstyleId: data.hairstyleId,
        hairstyleName: data.hairstyleName,
        beardId: data.beardId,
        beardName: data.beardName,
        lookSlot: data.lookSlot,
        targetColorName: data.targetColorName,
        customNotes: data.customNotes,
        tryOnType: "hairstyle_beard",
        parameters: { promptHint: data.prompt.slice(0, 300) },
        prompt: data.prompt,
        modelUsed: data.modelUsed,
        baseImageUrl: data.baseImageUrl,
        generatedImageUrl: "ephemeral://not-stored",
        resultImageUrl: "ephemeral://not-stored",
        resultImagePublicId: data.publicId,
        provider: data.provider,
        latencyMs: data.latencyMs,
        quotaConsumed: true,
        savedToLookbook: false,
        status: "completed",
      });
      const privateRoute = buildPrivateImageRoute("tryon", job._id.toString(), data.publicId);
      if (privateRoute) {
        job.resultImageUrl = privateRoute;
        job.generatedImageUrl = privateRoute;
        await job.save();
      }
      return { id: job._id.toString(), privateRoute };
    },
  };
}

export async function executeTryOnGenerate(
  rawBody: unknown,
  customDeps?: Partial<TryOnGenerateDeps>
): Promise<TryOnGenerateResponse> {
  const deps: TryOnGenerateDeps = { ...defaultDeps(), ...customDeps };

  const authUser = await deps.getUser();
  if (!authUser) {
    return { status: 401, body: { error: "Please log in.", code: "UNAUTHORIZED" } };
  }

  const parsed = TryOnGenerateSchema.safeParse(rawBody);
  if (!parsed.success) {
    return {
      status: 400,
      body: {
        error: parsed.error.issues[0]?.message ?? "Invalid try-on generation payload.",
        code: "VALIDATION_ERROR",
      },
    };
  }

  const { analysisId, hairstyleId, beardId, lookSlot, targetColorName, customNotes, resizedImageBase64 } = parsed.data;
  await deps.ensureDb();

  const sessionDoc = await deps.findOwnedSession(analysisId, authUser.id);
  if (!sessionDoc) {
    return {
      status: 404,
      body: { error: "Analysis session not found.", code: "NOT_FOUND" },
    };
  }

  // Enforce active per-session external generative opt-in consent before any external AI step
  const consentDoc = await deps.getConsent(authUser.id, analysisId);
  if (!hasActiveExternalTryOnConsent(consentDoc)) {
    return {
      status: 403,
      body: {
        error:
          "Active external generative preview consent for this analysis session is absent or has been withdrawn.",
        code: "EXTERNAL_CONSENT_REQUIRED",
      },
    };
  }

  const hairstyleDoc = await deps.findStyleByIdOrSlug(hairstyleId);
  if (!hairstyleDoc) {
    return {
      status: 404,
      body: { error: "Target hairstyle not found.", code: "STYLE_NOT_FOUND" },
    };
  }

  const isCleanShaven = !beardId || beardId === "clean_shaven";
  const beardDoc = !isCleanShaven ? await deps.findStyleByIdOrSlug(beardId) : null;
  if (!isCleanShaven && !beardDoc) {
    return {
      status: 404,
      body: { error: "Target beard style not found.", code: "STYLE_NOT_FOUND" },
    };
  }

  const traits = await deps.findSessionTraits(analysisId, authUser.id);
  const beardName = beardDoc ? beardDoc.name : "Clean-Shaven";
  const prompt = buildIdentityPreservingTryOnPrompt({
    hairstyleName: hairstyleDoc.name,
    barberSpec: hairstyleDoc.barberSpec,
    hairLengthSize: hairstyleDoc.barberSpec.topLength,
    hairSilhouette: hairstyleDoc.barberSpec.topStyle,
    targetColorName,
    beardName,
    beardDetails: beardDoc?.barberSpec.beardDetails || beardDoc?.barberSpec.topStyle,
    faceShape: traits.faceShape,
    hairTexture: traits.hairTexture,
    hairDensity: traits.hairDensity,
    currentColor: traits.currentColor,
    customNotes,
  });

  const provider = deps.getProvider();
  if (!provider.isConfigured()) {
    return {
      status: 503,
      body: {
        error:
          "Live external generative try-on is currently disabled or unconfigured. Use On-Device Style & Hair Colour Preview instead — never charged against your daily quota.",
        code: "TRYON_DISABLED",
        fallbackMode: "on_device_preview",
        prompt,
        hairstyleName: hairstyleDoc.name,
        beardName,
        capabilities: getTryOnCapabilities(),
      },
    };
  }

  if (!resizedImageBase64) {
    return {
      status: 400,
      body: {
        error: "A resized portrait image (<= 512px) is required to run generative try-on.",
        code: "VALIDATION_ERROR",
      },
    };
  }

  const decoded = decodeAndValidateBase64Image(resizedImageBase64);
  if (!decoded.ok) {
    return {
      status: 400,
      body: { error: decoded.error, code: "INVALID_IMAGE_DATA" },
    };
  }

  const quota = await deps.consumeQuota(authUser.id);
  if (!quota.allowed) {
    return {
      status: quota.code === "QUOTA_UNAVAILABLE" ? 503 : 429,
      body: {
        error:
          quota.code === "QUOTA_UNAVAILABLE"
            ? "Daily quota enforcement service is unavailable. External generation was blocked for safety."
            : `Daily generative try-on limit (${quota.limit}/day) reached. Instant On-Device Style & Hair Colour Preview remains available.`,
        code: quota.code ?? "DAILY_LIMIT_REACHED",
        remaining: 0,
        limit: quota.limit,
      },
    };
  }

  try {
    const mimeType = resizedImageBase64.startsWith("data:image/png")
      ? "image/png"
      : "image/jpeg";

    const result = await generateIdentityTryOnPreview(
      {
        imageBuffer: decoded.buffer,
        mimeType,
        prompt,
        width: Math.min(512, decoded.width),
        height: Math.min(512, decoded.height),
      },
      provider
    );

    if (
      !hasValidImageMagicBytes(result.imageBuffer) ||
      !getImageDimensionsFromBuffer(result.imageBuffer)
    ) {
      return {
        status: 502,
        body: {
          error: "External provider returned invalid or corrupted image bytes.",
          code: "INVALID_PROVIDER_OUTPUT",
        },
      };
    }

    const allowStorage = hasActiveStorageConsent(consentDoc);
    const uploaded = allowStorage
      ? await deps.storeTryOnImage(authUser.id, result.imageBuffer)
      : { publicId: "ephemeral" };

    const baseImageUrl =
      buildPrivateImageRoute("session", sessionDoc._id, sessionDoc.sourceImagePublicId) ||
      "ephemeral";

    const saved = await deps.persistTryOnJob({
      userId: authUser.id,
      analysisId: sessionDoc._id,
      hairstyleId: hairstyleDoc._id,
      hairstyleName: hairstyleDoc.name,
      beardId: beardDoc?._id,
      beardName,
      lookSlot,
      targetColorName,
      customNotes,
      baseImageUrl,
      prompt,
      provider: result.providerName,
      modelUsed: result.modelUsed,
      publicId: uploaded.publicId,
      latencyMs: result.latencyMs,
    });

    const inlineDataUrl = `data:image/jpeg;base64,${result.imageBuffer.toString("base64")}`;

    return {
      status: 201,
      body: {
        tryOnId: saved.id,
        status: "completed",
        isLiveGenerative: true,
        provider: result.providerName,
        modelUsed: result.modelUsed,
        hairstyleId: hairstyleDoc._id,
        hairstyleName: hairstyleDoc.name,
        beardId: beardDoc?._id ?? null,
        beardName,
        lookSlot: lookSlot ?? null,
        targetColorName: targetColorName ?? null,
        prompt,
        resultImageUrl: saved.privateRoute || inlineDataUrl,
        stored: allowStorage,
        latencyMs: result.latencyMs,
        quotaRemaining: quota.remaining,
        quotaLimit: quota.limit,
        disclaimer:
          "Preview for visualization only; actual results depend on natural hair density, texture, and growth patterns.",
      },
    };
  } catch (err) {
    if (err instanceof TryOnProviderError) {
      return {
        status: err.status,
        body: { error: err.message, code: err.code },
      };
    }
    throw err;
  }
}
