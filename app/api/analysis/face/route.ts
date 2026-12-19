import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { getActiveSessionConsent, hasActiveProcessingConsent } from "@/lib/consent";
import { consumeAtomicDailyQuota, DAILY_ANALYSIS_LIMIT } from "@/lib/rate-limit";
import { FaceAnalysisRequestSchema } from "@/lib/validators";
import { validateFaceQuality, estimateFaceShape } from "@/lib/face-shape";
import { AnalysisSession } from "@/models/AnalysisSession";
import { FaceAnalysis } from "@/models/FaceAnalysis";

export async function POST(req: Request) {
  try {
    const authUser = await getCurrentUser();
    if (!authUser) {
      return NextResponse.json({ error: "Please log in.", code: "UNAUTHORIZED" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = FaceAnalysisRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Invalid face landmark data.",
          code: "VALIDATION_ERROR",
        },
        { status: 400 }
      );
    }

    const { sessionId, qualityChecks, ratios, framesAveraged } = parsed.data;
    if (!mongoose.Types.ObjectId.isValid(sessionId)) {
      return NextResponse.json({ error: "Invalid sessionId.", code: "VALIDATION_ERROR" }, { status: 400 });
    }

    const qualityResult = validateFaceQuality(qualityChecks);
    if (!qualityResult.passed) {
      return NextResponse.json(
        {
          error: qualityResult.reasons[0],
          reasons: qualityResult.reasons,
          code: "UNUSABLE_FACE_PHOTO",
        },
        { status: 400 }
      );
    }

    await connectDB();

    const [sessionDoc, consentDoc] = await Promise.all([
      AnalysisSession.findOne({ _id: sessionId, userId: authUser.id }),
      getActiveSessionConsent(authUser.id, sessionId),
    ]);
    if (!sessionDoc) {
      return NextResponse.json({ error: "Analysis session not found.", code: "NOT_FOUND" }, { status: 404 });
    }
    if (!hasActiveProcessingConsent(consentDoc)) {
      return NextResponse.json(
        { error: "Active photo-processing consent is required for this analysis session.", code: "CONSENT_REQUIRED" },
        { status: 403 }
      );
    }

    // Atomic daily analysis quota enforcement (prevents concurrent bypass)
    const quota = await consumeAtomicDailyQuota(authUser.id, "analysis", DAILY_ANALYSIS_LIMIT);
    if (!quota.allowed) {
      return NextResponse.json(
        {
          error:
            quota.code === "QUOTA_UNAVAILABLE"
              ? "Daily analysis quota service is temporarily unavailable."
              : `Daily analysis limit (${DAILY_ANALYSIS_LIMIT}/day) reached. Resets at UTC midnight.`,
          code: quota.code,
        },
        { status: quota.code === "QUOTA_UNAVAILABLE" ? 503 : 429 }
      );
    }

    const estimation = estimateFaceShape(ratios, qualityChecks);
    const captureQuality = {
      ...estimation.captureQuality,
      ...(typeof framesAveraged === "number" ? { framesAveraged } : {}),
    };

    const faceDoc = await FaceAnalysis.findOneAndUpdate(
      { sessionId: sessionDoc._id, userId: authUser.id },
      {
        $set: {
          qualityChecks: {
            faceCount: qualityChecks.faceCount,
            yawDeg: qualityChecks.yawDeg,
            pitchDeg: qualityChecks.pitchDeg,
            rollDeg: qualityChecks.rollDeg,
            brightnessScore: qualityChecks.brightnessScore,
            contrastScore: qualityChecks.contrastScore,
            sharpnessScore: qualityChecks.sharpnessScore,
            passed: true,
          },
          ratios: {
            ...ratios,
            jawTaper: ratios.jawTaper ?? Number(((ratios.foreheadToJaw + ratios.cheekboneToJaw) / 2).toFixed(3)),
            chinSharpness: ratios.chinSharpness ?? Number(((150 - ratios.chinAngleDeg) / 50).toFixed(3)),
          },
          estimatedFaceShape: estimation.estimatedFaceShape,
          secondaryFaceShape: estimation.secondaryFaceShape,
          confidencePct: estimation.confidencePct,
          secondaryConfidencePct: estimation.secondaryConfidencePct,
          probabilitiesPct: estimation.probabilitiesPct,
          captureQuality,
          confidence: estimation.confidence,
          modelVersion: "mediapipe-face-landmarker-v1+gaussian-v2.0",
        },
      },
      { upsert: true, new: true }
    );

    sessionDoc.faceAnalysisId = faceDoc._id;
    sessionDoc.confirmedFaceShape =
      estimation.estimatedFaceShape === "inconclusive"
        ? estimation.secondaryFaceShape
        : estimation.estimatedFaceShape;
    sessionDoc.captureQuality = captureQuality;
    sessionDoc.status = "face_analyzed";
    await sessionDoc.save();

    return NextResponse.json(
      {
        faceAnalysisId: faceDoc._id.toString(),
        estimatedFaceShape: estimation.estimatedFaceShape,
        primaryShape: estimation.primaryShape,
        secondaryFaceShape: estimation.secondaryFaceShape,
        confidencePct: estimation.confidencePct,
        secondaryConfidencePct: estimation.secondaryConfidencePct,
        probabilitiesPct: estimation.probabilitiesPct,
        confidence: estimation.confidence,
        analysisQuality: estimation.analysisQuality,
        analysisQualityFactors: estimation.analysisQualityFactors,
        captureQuality,
        isInconclusive: estimation.isInconclusive,
        needsUserConfirmation: estimation.needsUserConfirmation,
        reasoning: estimation.reasoning,
        disclaimer: estimation.disclaimer,
        ratios,
        scores: estimation.scores,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/analysis/face error:", err);
    return NextResponse.json(
      { error: "Face analysis failed. Please try again.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
