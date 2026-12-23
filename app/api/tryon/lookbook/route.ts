import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { getCurrentUser } from "@/lib/auth";
import { buildPrivateImageRoute, isCloudinaryConfigured, uploadUserImage } from "@/lib/cloudinary";
import { getActiveSessionConsent, hasActiveStorageConsent } from "@/lib/consent";
import { connectDB } from "@/lib/db";
import { buildIdentityPreservingTryOnPrompt } from "@/lib/prompts";
import { decodeAndValidateBase64Image, SaveLookbookSchema } from "@/lib/validators";
import { AnalysisSession, FaceAnalysis, HairAnalysis, Style, TryOnJob } from "@/models";

export const runtime = "nodejs";

export async function GET() {
  try {
    const authUser = await getCurrentUser();
    if (!authUser) {
      return NextResponse.json({ error: "Please log in.", code: "UNAUTHORIZED" }, { status: 401 });
    }

    await connectDB();

    const jobs = await TryOnJob.find({
      userId: authUser.id,
      savedToLookbook: true,
    })
      .sort({ createdAt: -1 })
      .limit(24)
      .lean();

    const styleIds = Array.from(
      new Set(
        jobs
          .flatMap((j) => [j.hairstyleId?.toString(), j.styleId?.toString(), j.beardId?.toString()])
          .filter((v): v is string => Boolean(v && mongoose.Types.ObjectId.isValid(v)))
      )
    );

    const sessionIds = Array.from(
      new Set(
        jobs
          .map((j) => (j.analysisId || j.sessionId)?.toString())
          .filter((v): v is string => Boolean(v && mongoose.Types.ObjectId.isValid(v)))
      )
    );

    const [styles, sessions] = await Promise.all([
      styleIds.length > 0 ? Style.find({ _id: { $in: styleIds } }).lean() : Promise.resolve([]),
      sessionIds.length > 0
        ? AnalysisSession.find({ _id: { $in: sessionIds }, userId: authUser.id })
            .select("_id sourceImagePublicId confirmedFaceShape")
            .lean()
        : Promise.resolve([]),
    ]);

    const styleMap = new Map(styles.map((s) => [s._id.toString(), s]));
    const sessionMap = new Map(sessions.map((s) => [s._id.toString(), s]));

    const items = jobs.map((job) => {
      const targetStyleId = (job.hairstyleId || job.styleId)?.toString();
      const hairStyle = targetStyleId ? styleMap.get(targetStyleId) : undefined;
      const beardStyle = job.beardId ? styleMap.get(job.beardId.toString()) : undefined;
      const sid = (job.analysisId || job.sessionId)?.toString();
      const sessionDoc = sid ? sessionMap.get(sid) : undefined;

      const privateTryOnUrl = buildPrivateImageRoute(
        "tryon",
        job._id.toString(),
        job.resultImagePublicId
      );
      const privateSessionUrl = sessionDoc
        ? buildPrivateImageRoute("session", sessionDoc._id.toString(), sessionDoc.sourceImagePublicId)
        : null;

      return {
        id: job._id.toString(),
        analysisId: sid ?? "",
        hairstyleId: targetStyleId ?? "",
        hairstyleName: job.hairstyleName || hairStyle?.name || "Custom Look",
        celebritySlug: job.celebritySlug ?? null,
        celebrityName: job.celebrityName ?? null,
        beardId: job.beardId?.toString() ?? null,
        beardName: job.beardName || beardStyle?.name || "Clean-Shaven",
        mustacheStyle: job.mustacheStyle ?? null,
        selectionMode: job.selectionMode ?? null,
        customNotes: job.customNotes || "",
        provider: job.provider,
        modelUsed: job.modelUsed || job.provider,
        isLiveGenerative:
          job.provider === "cloudflare-flux2-klein-4b" ||
          job.provider === "replicate-instantid" ||
          job.provider === "fal-flux-dev",
        prompt: job.prompt || job.parameters?.promptHint || "",
        previewUrl:
          privateTryOnUrl ||
          job.previewDataUrl ||
          hairStyle?.referenceImageUrl ||
          "/images/placeholders/men-hair-placeholder.svg",
        baseImageUrl: privateSessionUrl,
        confirmedFaceShape: sessionDoc?.confirmedFaceShape || null,
        barberSpec: hairStyle?.barberSpec
          ? {
              ...hairStyle.barberSpec,
              beardDetails:
                beardStyle?.barberSpec?.beardDetails ||
                beardStyle?.barberSpec?.topStyle ||
                hairStyle.barberSpec.beardDetails,
            }
          : null,
        referenceImageUrl:
          hairStyle?.referenceImageUrl || "/images/placeholders/men-hair-placeholder.svg",
        maintenanceLevel: hairStyle?.maintenanceLevel || "medium",
        createdAt: job.createdAt,
      };
    });

    return NextResponse.json({ items });
  } catch (err) {
    console.error("GET /api/tryon/lookbook error:", err);
    return NextResponse.json(
      { error: "Unable to load saved try-on previews.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const authUser = await getCurrentUser();
    if (!authUser) {
      return NextResponse.json({ error: "Please log in.", code: "UNAUTHORIZED" }, { status: 401 });
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body.", code: "VALIDATION_ERROR" },
        { status: 400 }
      );
    }
    const parsed = SaveLookbookSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Invalid lookbook save payload.",
          code: "VALIDATION_ERROR",
        },
        { status: 400 }
      );
    }

    const {
      analysisId,
      hairstyleId,
      beardId,
      mustacheStyle,
      selectionMode,
      tryOnJobId,
      provider,
      modelUsed,
      customNotes,
    } = parsed.data;

    if (!mongoose.Types.ObjectId.isValid(analysisId)) {
      return NextResponse.json({ error: "Analysis session not found.", code: "NOT_FOUND" }, { status: 404 });
    }

    await connectDB();

    const [sessionDoc, consentDoc] = await Promise.all([
      AnalysisSession.findOne({ _id: analysisId, userId: authUser.id })
        .select("_id sourceImagePublicId confirmedFaceShape")
        .lean(),
      getActiveSessionConsent(authUser.id, analysisId),
    ]);

    if (!sessionDoc) {
      return NextResponse.json({ error: "Analysis session not found.", code: "NOT_FOUND" }, { status: 404 });
    }

    // Check optional rendered preview image bytes if user explicitly chose to save this preview snapshot
    let validatedPreview: { buffer: Buffer; dataUrl: string } | null = null;
    if (parsed.data.renderedImageBase64) {
      const decoded = decodeAndValidateBase64Image(parsed.data.renderedImageBase64);
      if (!decoded.ok) {
        return NextResponse.json({ error: decoded.error, code: "INVALID_IMAGE_DATA" }, { status: 400 });
      }
      validatedPreview = {
        buffer: decoded.buffer,
        dataUrl: parsed.data.renderedImageBase64,
      };
    }

    // If an existing generated TryOnJob ID was supplied, mark it saved to Lookbook (owner-checked)
    if (tryOnJobId) {
      if (!mongoose.Types.ObjectId.isValid(tryOnJobId)) {
        return NextResponse.json({ error: "Try-on record not found.", code: "NOT_FOUND" }, { status: 404 });
      }
      const existing = await TryOnJob.findOne({ _id: tryOnJobId, userId: authUser.id });
      if (!existing) {
        return NextResponse.json({ error: "Try-on record not found.", code: "NOT_FOUND" }, { status: 404 });
      }
      existing.savedToLookbook = true;
      existing.isFavourite = true;
      if (mustacheStyle) existing.mustacheStyle = mustacheStyle;
      if (selectionMode) existing.selectionMode = selectionMode;
      if (
        validatedPreview &&
        (!existing.resultImagePublicId || existing.resultImagePublicId === "ephemeral")
      ) {
        existing.previewDataUrl = validatedPreview.dataUrl;
      }
      await existing.save();

      return NextResponse.json(
        {
          id: existing._id.toString(),
          savedToLookbook: true,
        },
        { status: 200 }
      );
    }

    if (!hairstyleId) {
      return NextResponse.json(
        { error: "hairstyleId is required when tryOnJobId is not provided.", code: "VALIDATION_ERROR" },
        { status: 400 }
      );
    }

    const hairQuery = mongoose.Types.ObjectId.isValid(hairstyleId)
      ? { _id: hairstyleId }
      : { slug: hairstyleId.toLowerCase() };
    const hairstyleDoc = await Style.findOne(hairQuery).lean();
    if (!hairstyleDoc) {
      return NextResponse.json({ error: "Hairstyle not found.", code: "STYLE_NOT_FOUND" }, { status: 404 });
    }

    const isCleanShaven = !beardId || beardId === "clean_shaven";
    const beardDoc = !isCleanShaven
      ? await Style.findOne(
          mongoose.Types.ObjectId.isValid(beardId)
            ? { _id: beardId }
            : { slug: beardId.toLowerCase() }
        ).lean()
      : null;

    const [face, hair] = await Promise.all([
      FaceAnalysis.findOne({ sessionId: analysisId, userId: authUser.id }).lean(),
      HairAnalysis.findOne({ sessionId: analysisId, userId: authUser.id }).lean(),
    ]);
    const traits = hair?.userConfirmed ?? hair?.aiEstimates;
    const beardName = beardDoc ? beardDoc.name : "Clean-Shaven";

    const resolvedPrompt =
      parsed.data.prompt?.trim() ||
      buildIdentityPreservingTryOnPrompt({
        hairstyleName: hairstyleDoc.name,
        barberSpec: hairstyleDoc.barberSpec,
        beardName,
        beardDetails: beardDoc?.barberSpec.beardDetails || beardDoc?.barberSpec.topStyle,
        faceShape:
          sessionDoc.confirmedFaceShape || face?.userCorrectedFaceShape || face?.estimatedFaceShape,
        hairTexture: traits?.hairTexture,
        hairDensity: traits?.hairDensity,
        currentColor: hair?.aiEstimates?.currentColor,
        customNotes,
      });

    let publicId = "ephemeral";
    if (
      validatedPreview &&
      isCloudinaryConfigured() &&
      hasActiveStorageConsent(consentDoc)
    ) {
      const uploaded = await uploadUserImage(validatedPreview.buffer, authUser.id, "tryons");
      publicId = uploaded.publicId;
    }

    const job = await TryOnJob.create({
      userId: authUser.id,
      sessionId: sessionDoc._id,
      analysisId: sessionDoc._id,
      styleId: hairstyleDoc._id,
      hairstyleId: hairstyleDoc._id,
      hairstyleName: hairstyleDoc.name,
      beardId: beardDoc?._id,
      beardName,
      customNotes,
      tryOnType: "hairstyle_beard",
      parameters: {
        targetColorHex: parsed.data.targetColorHex,
        intensity: parsed.data.intensity,
        promptHint: resolvedPrompt.slice(0, 300),
      },
      prompt: resolvedPrompt,
      modelUsed,
      baseImageUrl:
        buildPrivateImageRoute("session", sessionDoc._id.toString(), sessionDoc.sourceImagePublicId) ||
        "ephemeral",
      generatedImageUrl: "ephemeral://on-device-preview",
      resultImageUrl: "ephemeral://on-device-preview",
      resultImagePublicId: publicId,
      previewDataUrl: publicId === "ephemeral" && validatedPreview ? validatedPreview.dataUrl : undefined,
      provider,
      latencyMs: 0,
      quotaConsumed: false,
      savedToLookbook: true,
      isFavourite: true,
      status: "completed",
    });

    const privateRoute = buildPrivateImageRoute("tryon", job._id.toString(), publicId);
    if (privateRoute) {
      job.resultImageUrl = privateRoute;
      job.generatedImageUrl = privateRoute;
      await job.save();
    }

    return NextResponse.json(
      {
        id: job._id.toString(),
        savedToLookbook: true,
        previewUrl: privateRoute || job.previewDataUrl || hairstyleDoc.referenceImageUrl,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/tryon/lookbook error:", err);
    return NextResponse.json(
      { error: "Unable to save preview to Lookbook.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
