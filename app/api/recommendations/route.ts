import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { getActiveSessionConsent, verifySessionProcessingConsent } from "@/lib/consent";
import { checkPersistentRateLimit } from "@/lib/rate-limit";
import { ensureCatalogueSeeded } from "@/lib/catalogue-seed";
import {
  buildBarberExecutionBlueprint,
  buildFaceEnhancementCoach,
  buildStyleDecisionSummary,
  computeBoundedFeedbackDelta,
  rankStylesForProfile,
} from "@/lib/recommender";
import { generateGroundedStyleExplanations } from "@/lib/ai";
import {
  AnalysisSession,
  FaceAnalysis,
  Feedback,
  HairAnalysis,
  UserPreference,
  Style,
  Recommendation,
} from "@/models";

export const runtime = "nodejs";
export const maxDuration = 30;

const RecommendationRequestSchema = z.object({
  sessionId: z.string().min(1),
  category: z.enum(["men_hair", "women_hair"]).optional(),
  maintenanceLevel: z.enum(["low", "medium", "high"]).optional(),
  styleVibe: z.enum(["classic", "modern", "casual", "bold", "professional"]).optional(),
});

export async function POST(req: Request) {
  try {
    const authUser = await getCurrentUser();
    if (!authUser) {
      return NextResponse.json({ error: "Please log in.", code: "UNAUTHORIZED" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = RecommendationRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid request.", code: "VALIDATION_ERROR" },
        { status: 400 }
      );
    }

    const { sessionId } = parsed.data;
    if (!mongoose.Types.ObjectId.isValid(sessionId)) {
      return NextResponse.json({ error: "Invalid sessionId.", code: "VALIDATION_ERROR" }, { status: 400 });
    }

    await connectDB();

    const rate = await checkPersistentRateLimit(`rec:hair:${authUser.id}`, 30, 15 * 60 * 1000, {
      failClosed: true,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error:
            rate.code === "RATE_LIMIT_UNAVAILABLE"
              ? "Rate-limiting service is temporarily unavailable."
              : "Too many recommendation requests. Please wait a few minutes.",
          code: rate.code ?? "RATE_LIMITED",
        },
        { status: rate.code === "RATE_LIMIT_UNAVAILABLE" ? 503 : 429 }
      );
    }

    const [sessionDoc, consentDoc, faceDoc, hairDoc, prefsDoc, priorSessions] = await Promise.all([
      AnalysisSession.findOne({ _id: sessionId, userId: authUser.id }),
      getActiveSessionConsent(authUser.id, sessionId),
      FaceAnalysis.findOne({ sessionId, userId: authUser.id }).lean(),
      HairAnalysis.findOne({ sessionId, userId: authUser.id }).lean(),
      UserPreference.findOne({ userId: authUser.id }).lean(),
      AnalysisSession.find({ userId: authUser.id, _id: { $ne: sessionId } })
        .sort({ createdAt: -1 })
        .limit(5)
        .select("confirmedFaceShape topStyleName")
        .lean(),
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

    // Ensure curated catalogue is additively seeded
    await ensureCatalogueSeeded();

    const genderFocus =
      prefsDoc?.genderFocus ??
      (prefsDoc?.groomingCategory === "women_hair" ? "womens" : "mens");

    const categoryQuery = parsed.data.category
      ? { category: parsed.data.category }
      : genderFocus === "all"
      ? { category: { $in: ["men_hair", "women_hair"] } }
      : { category: genderFocus === "womens" ? "women_hair" : "men_hair" };

    // Aggregate anonymized recommendation satisfaction counts (zero PII) as a bounded ±3 pt tie-breaker
    const feedbackSignals: Record<string, number> = {};
    try {
      const recentFeedback = await Feedback.find({ targetType: "recommendation" })
        .sort({ createdAt: -1 })
        .limit(200)
        .select("sessionId wasAccurate")
        .lean();
      if (recentFeedback.length > 0) {
        const fbSessionIds = recentFeedback.map((f) => f.sessionId);
        const fbRecs = await Recommendation.find({
          sessionId: { $in: fbSessionIds },
          recommendationType: "hairstyle",
        })
          .select("sessionId items")
          .lean();
        const topStyleBySession = new Map<string, string>();
        for (const r of fbRecs) {
          const topItem = r.items?.[0];
          if (topItem?.styleId) {
            topStyleBySession.set(r.sessionId.toString(), topItem.styleId.toString());
          }
        }
        const tallies = new Map<string, { pos: number; neg: number }>();
        for (const fb of recentFeedback) {
          const sid = topStyleBySession.get(fb.sessionId.toString());
          if (!sid) continue;
          const cur = tallies.get(sid) ?? { pos: 0, neg: 0 };
          if (fb.wasAccurate) cur.pos += 1;
          else cur.neg += 1;
          tallies.set(sid, cur);
        }
        for (const [styleId, counts] of tallies.entries()) {
          feedbackSignals[styleId] = computeBoundedFeedbackDelta(counts.pos, counts.neg);
        }
      }
    } catch {
      // Non-fatal: continue with neutral 0 feedback signals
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
        hairDoc?.userConfirmed?.hairLength || hairDoc?.aiEstimates?.hairLength || "unknown",
      hairDensity:
        hairDoc?.userConfirmed?.hairDensity || hairDoc?.aiEstimates?.hairDensity || "unknown",
      currentColor: hairDoc?.aiEstimates?.currentColor || "unknown",
      maintenanceLevel: parsed.data.maintenanceLevel || prefsDoc?.maintenanceLevel || "medium",
      styleVibe: parsed.data.styleVibe || prefsDoc?.styleVibe || "modern",
      ratios: faceDoc?.ratios,
      feedbackSignals,
    };

    const candidates = await Style.find(categoryQuery).lean();
    const normalizedCandidates = candidates.map((c) => ({
      ...c,
      _id: c._id.toString(),
    }));

    const ranked = rankStylesForProfile(
      normalizedCandidates as unknown as Parameters<typeof rankStylesForProfile>[0],
      profile,
      { limit: 4 }
    );

    const historySummary = {
      previousSessionCount: priorSessions.length,
      recentFaceShapes: Array.from(
        new Set(priorSessions.map((s) => s.confirmedFaceShape).filter((v): v is string => Boolean(v)))
      ),
      recentTopStyles: Array.from(
        new Set(priorSessions.map((s) => s.topStyleName).filter((v): v is string => Boolean(v)))
      ),
    };

    const llmResult = await generateGroundedStyleExplanations({
      profile,
      historySummary,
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
    const faceEnhancementCoach = buildFaceEnhancementCoach(profile.faceShape, faceDoc?.ratios);

    const enriched = ranked.map((r) => ({
      ranked: r,
      explanation: llmResult?.map[r.style.slug] || r.deterministicExplanation,
      decisionSummary: buildStyleDecisionSummary(r, profile),
      barberBlueprint: buildBarberExecutionBlueprint(r.style, {
        faceShape: profile.faceShape,
      }),
    }));

    const items = enriched.map(({ ranked: r, explanation, decisionSummary, barberBlueprint }) => ({
      styleId: new mongoose.Types.ObjectId(r.style._id),
      rank: r.rank,
      matchScore: r.matchScore,
      scoreBreakdown: r.scoreBreakdown,
      explanation,
      barberCard: r.style.barberSpec,
      decisionSummary,
      barberBlueprint,
    }));

    const recDoc = await Recommendation.findOneAndUpdate(
      { sessionId: sessionDoc._id, userId: authUser.id, recommendationType: "hairstyle" },
      {
        $set: {
          items,
          faceEnhancementCoach,
          explanationSource,
          modelVersion,
        },
      },
      { upsert: true, new: true }
    );

    sessionDoc.topStyleName = ranked[0]?.style.name;
    sessionDoc.status = "recommended";
    await sessionDoc.save();

    return NextResponse.json(
      {
        recommendationId: recDoc._id.toString(),
        explanationSource,
        modelVersion,
        profile,
        faceEnhancementCoach,
        items: enriched.map(({ ranked: r, explanation, decisionSummary, barberBlueprint }) => ({
          rank: r.rank,
          styleId: r.style._id,
          slug: r.style.slug,
          name: r.style.name,
          category: r.style.category,
          referenceImageUrl: r.style.referenceImageUrl,
          maintenanceLevel: r.style.maintenanceLevel,
          matchScore: r.matchScore,
          scoreBreakdown: r.scoreBreakdown,
          explanation,
          limitationsNote: r.limitationsNote ?? null,
          pairedBeardSlugs: r.style.pairedBeardSlugs ?? [],
          barberCard: r.style.barberSpec,
          decisionSummary,
          barberBlueprint,
        })),
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/recommendations error:", err);
    return NextResponse.json(
      { error: "Unable to generate recommendations.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
