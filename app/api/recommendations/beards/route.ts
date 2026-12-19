import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { getActiveSessionConsent, verifySessionProcessingConsent } from "@/lib/consent";
import { checkPersistentRateLimit } from "@/lib/rate-limit";
import {
  buildBarberExecutionBlueprint,
  buildStyleDecisionSummary,
  rankStylesForProfile,
} from "@/lib/recommender";
import { generateGroundedStyleExplanations } from "@/lib/ai";
import { SEED_STYLES } from "@/lib/style-catalogue-data";
import {
  AnalysisSession,
  FaceAnalysis,
  HairAnalysis,
  UserPreference,
  Style,
  Recommendation,
} from "@/models";

export const runtime = "nodejs";
export const maxDuration = 30;

const BeardRecSchema = z.object({
  sessionId: z.string().min(1),
  selectedHairstyleId: z.string().optional(),
  maintenanceLevel: z.enum(["low", "medium", "high"]).optional(),
});

export async function POST(req: Request) {
  try {
    const authUser = await getCurrentUser();
    if (!authUser) {
      return NextResponse.json({ error: "Please log in.", code: "UNAUTHORIZED" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = BeardRecSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid request.", code: "VALIDATION_ERROR" },
        { status: 400 }
      );
    }

    const { sessionId, selectedHairstyleId } = parsed.data;
    if (!mongoose.Types.ObjectId.isValid(sessionId)) {
      return NextResponse.json({ error: "Invalid sessionId.", code: "VALIDATION_ERROR" }, { status: 400 });
    }

    await connectDB();

    const rate = await checkPersistentRateLimit(`rec:beard:${authUser.id}`, 30, 15 * 60 * 1000, {
      failClosed: true,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error:
            rate.code === "RATE_LIMIT_UNAVAILABLE"
              ? "Rate-limiting service is temporarily unavailable."
              : "Too many beard recommendation requests. Please wait a few minutes.",
          code: rate.code ?? "RATE_LIMITED",
        },
        { status: rate.code === "RATE_LIMIT_UNAVAILABLE" ? 503 : 429 }
      );
    }

    const [sessionDoc, consentDoc, faceDoc, hairDoc, prefsDoc] = await Promise.all([
      AnalysisSession.findOne({ _id: sessionId, userId: authUser.id }).lean(),
      getActiveSessionConsent(authUser.id, sessionId),
      FaceAnalysis.findOne({ sessionId, userId: authUser.id }).lean(),
      HairAnalysis.findOne({ sessionId, userId: authUser.id }).lean(),
      UserPreference.findOne({ userId: authUser.id }).lean(),
    ]);

    if (!sessionDoc) {
      return NextResponse.json({ error: "Analysis session not found.", code: "NOT_FOUND" }, { status: 404 });
    }

    if (!verifySessionProcessingConsent(consentDoc, authUser.id, sessionId)) {
      return NextResponse.json(
        {
          error:
            "Active photo-processing consent for this analysis session is missing or has been withdrawn.",
          code: "CONSENT_REQUIRED",
        },
        { status: 403 }
      );
    }

    if ((await Style.countDocuments()) === 0) {
      await Style.insertMany(SEED_STYLES);
    }

    let pairedBeardSlugs: string[] = [];
    if (selectedHairstyleId && mongoose.Types.ObjectId.isValid(selectedHairstyleId)) {
      const hairStyle = await Style.findById(selectedHairstyleId).lean();
      pairedBeardSlugs = hairStyle?.pairedBeardSlugs ?? [];
    }

    const profile = {
      faceShape:
        sessionDoc.confirmedFaceShape ||
        faceDoc?.userCorrectedFaceShape ||
        faceDoc?.estimatedFaceShape ||
        "inconclusive",
      secondaryFaceShape: faceDoc?.secondaryFaceShape,
      faceConfidencePct: faceDoc?.confidencePct,
      secondaryConfidencePct: faceDoc?.secondaryConfidencePct,
      hairTexture:
        hairDoc?.userConfirmed?.hairTexture || hairDoc?.aiEstimates?.hairTexture || "unknown",
      hairLength:
        hairDoc?.userConfirmed?.beardLength === "full" ||
        hairDoc?.userConfirmed?.beardLength === "medium"
          ? "medium"
          : hairDoc?.userConfirmed?.beardLength === "short" ||
            hairDoc?.userConfirmed?.beardLength === "stubble" ||
            hairDoc?.userConfirmed?.beardLength === "none"
          ? "short"
          : "unknown",
      hairDensity:
        hairDoc?.userConfirmed?.hairDensity || hairDoc?.aiEstimates?.hairDensity || "unknown",
      currentColor: hairDoc?.aiEstimates?.currentColor || "unknown",
      maintenanceLevel: parsed.data.maintenanceLevel || prefsDoc?.maintenanceLevel || "medium",
      styleVibe: prefsDoc?.styleVibe || "modern",
      ratios: faceDoc?.ratios,
    };

    const beards = await Style.find({ category: "beard" }).lean();
    const normalized = beards.map((b) => ({ ...b, _id: b._id.toString() }));

    const ranked = rankStylesForProfile(
      normalized as unknown as Parameters<typeof rankStylesForProfile>[0],
      profile,
      { limit: 3, selectedHairstylePairedBeardSlugs: pairedBeardSlugs }
    );

    const llmResult = await generateGroundedStyleExplanations({
      profile: { ...profile, recommendationTarget: "beard" },
      candidates: ranked.map((r) => ({
        slug: r.style.slug,
        name: r.style.name,
        matchScore: r.matchScore,
        maintenanceLevel: r.style.maintenanceLevel,
        limitationsNote: r.limitationsNote,
      })),
    });

    const explanationSource = llmResult ? "llm_grounded" : "deterministic_fallback";
    const modelVersion = llmResult?.modelVersion ?? "weighted-recommender-v1.0";

    const enriched = ranked.map((r) => ({
      ranked: r,
      explanation: llmResult?.map[r.style.slug] || r.deterministicExplanation,
      decisionSummary: buildStyleDecisionSummary(r, profile, r.style.name),
      barberBlueprint: buildBarberExecutionBlueprint(r.style, {
        beardName: r.style.name,
        faceShape: profile.faceShape,
      }),
    }));

    const recDoc = await Recommendation.findOneAndUpdate(
      { sessionId: sessionDoc._id, userId: authUser.id, recommendationType: "beard" },
      {
        $set: {
          items: enriched.map(({ ranked: r, explanation, decisionSummary, barberBlueprint }) => ({
            styleId: new mongoose.Types.ObjectId(r.style._id),
            rank: r.rank,
            matchScore: r.matchScore,
            scoreBreakdown: r.scoreBreakdown,
            explanation,
            barberCard: r.style.barberSpec,
            decisionSummary,
            barberBlueprint,
          })),
          explanationSource,
          modelVersion,
        },
      },
      { upsert: true, new: true }
    );

    return NextResponse.json(
      {
        recommendationId: recDoc._id.toString(),
        explanationSource,
        items: enriched.map(({ ranked: r, explanation, decisionSummary, barberBlueprint }) => ({
          rank: r.rank,
          styleId: r.style._id,
          slug: r.style.slug,
          name: r.style.name,
          category: r.style.category,
          referenceImageUrl: r.style.referenceImageUrl,
          maintenanceLevel: r.style.maintenanceLevel,
          matchScore: r.matchScore,
          compatibleWithSelectedHairstyle: pairedBeardSlugs.includes(r.style.slug),
          explanation,
          limitationsNote: r.limitationsNote ?? null,
          barberCard: r.style.barberSpec,
          decisionSummary,
          barberBlueprint,
        })),
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/recommendations/beards error:", err);
    return NextResponse.json(
      { error: "Unable to generate beard recommendations.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
