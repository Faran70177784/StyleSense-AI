import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import {
  ensureCelebritiesSeeded,
  scoreCelebrityLook,
  type CelebrityMatchProfile,
} from "@/lib/celebrity-service";
import { SEED_CELEBRITIES, type SeedCelebrityItem } from "@/lib/celebrity-catalogue-data";
import {
  AnalysisSession,
  CelebrityLook,
  FaceAnalysis,
  HairAnalysis,
  UserPreference,
} from "@/models";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const faceShapeFilter = searchParams.get("faceShape")?.trim().toLowerCase() || "";
    const genderFilter = searchParams.get("genderFocus")?.trim().toLowerCase() || "";
    const search = searchParams.get("search")?.trim().toLowerCase() || "";
    const slugFilter = searchParams.get("slug")?.trim().toLowerCase() || "";

    let items: SeedCelebrityItem[] = SEED_CELEBRITIES;
    let source: "mongodb" | "fallback" = "fallback";
    let userProfile: CelebrityMatchProfile | undefined;
    let latestSessionId: string | null = null;

    try {
      await connectDB();
      await ensureCelebritiesSeeded();
      const dbDocs = await CelebrityLook.find({ isActive: { $ne: false } }).sort({ name: 1 }).lean();
      if (dbDocs.length > 0) {
        items = dbDocs.map((d) => ({
          slug: d.slug,
          name: d.name,
          category: d.category,
          genderFocus: d.genderFocus,
          faceShapes: d.faceShapes,
          imageUrl: d.imageUrl,
          imageAttribution: d.imageAttribution,
          hairStyleName: d.hairStyleName,
          hairLengthSize: d.hairLengthSize,
          hairSilhouette: d.hairSilhouette,
          beardStyle: d.beardStyle,
          mustacheStyle: d.mustacheStyle,
          hairColorTone: d.hairColorTone,
          bestForTextures: d.bestForTextures,
          barberBlueprint: d.barberBlueprint,
        }));
        source = "mongodb";
      }

      const authUser = await getCurrentUser();
      if (authUser) {
        const [latestSession, prefs] = await Promise.all([
          AnalysisSession.findOne({ userId: authUser.id }).sort({ createdAt: -1 }).lean(),
          UserPreference.findOne({ userId: authUser.id }).lean(),
        ]);
        latestSessionId = latestSession?._id.toString() ?? null;
        const [faceDoc, hairDoc] = latestSessionId
          ? await Promise.all([
              FaceAnalysis.findOne({ sessionId: latestSessionId, userId: authUser.id }).lean(),
              HairAnalysis.findOne({ sessionId: latestSessionId, userId: authUser.id }).lean(),
            ])
          : [null, null];

        const traits = hairDoc?.userConfirmed ?? hairDoc?.aiEstimates;
        userProfile = {
          faceShape:
            latestSession?.confirmedFaceShape ||
            faceDoc?.userCorrectedFaceShape ||
            faceDoc?.estimatedFaceShape ||
            null,
          secondaryFaceShape: faceDoc?.secondaryFaceShape ?? null,
          faceConfidencePct: faceDoc?.confidencePct ?? null,
          hairTexture: traits?.hairTexture ?? null,
          genderFocus:
            prefs?.genderFocus ??
            (prefs?.groomingCategory === "women_hair" ? "womens" : "mens"),
        };
      }
    } catch {
      // Graceful fallback to SEED_CELEBRITIES if MongoDB is temporarily unavailable
    }

    let filtered = items;
    if (slugFilter) {
      filtered = filtered.filter((c) => c.slug === slugFilter);
    }
    if (faceShapeFilter && faceShapeFilter !== "all") {
      filtered = filtered.filter((c) => c.faceShapes.includes(faceShapeFilter));
    }
    if (genderFilter && genderFilter !== "all") {
      filtered = filtered.filter((c) => c.genderFocus === genderFilter || c.genderFocus === "all");
    }
    if (search) {
      filtered = filtered.filter(
        (c) =>
          c.name.toLowerCase().includes(search) ||
          c.hairStyleName.toLowerCase().includes(search) ||
          c.beardStyle.toLowerCase().includes(search) ||
          c.faceShapes.some((s) => s.includes(search))
      );
    }

    const scored = filtered
      .map((c) => scoreCelebrityLook(c, userProfile))
      .sort((a, b) => b.matchScore - a.matchScore || a.name.localeCompare(b.name));

    const topMatches = userProfile?.faceShape
      ? scored.filter((c) => c.matchesFaceShape).slice(0, 3)
      : scored.slice(0, 3);

    return NextResponse.json({
      source,
      total: scored.length,
      celebrities: scored,
      topMatches,
      userContext: userProfile
        ? {
            latestSessionId,
            faceShape: userProfile.faceShape ?? null,
            faceConfidencePct: userProfile.faceConfidencePct ?? null,
            secondaryFaceShape: userProfile.secondaryFaceShape ?? null,
            hairTexture: userProfile.hairTexture ?? "unknown",
            genderFocus: userProfile.genderFocus ?? "mens",
          }
        : null,
    });
  } catch (err) {
    console.error("GET /api/celebrities error:", err);
    return NextResponse.json(
      { error: "Unable to load Celebrity Lookbook.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
