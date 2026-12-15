import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { getActiveSessionConsent, hasActiveProcessingConsent } from "@/lib/consent";
import { buildHonestHairProfile } from "@/lib/hair-profile";
import { HairAnalysisRequestSchema } from "@/lib/validators";
import { AnalysisSession } from "@/models/AnalysisSession";
import { HairAnalysis } from "@/models/HairAnalysis";
import { UserPreference } from "@/models/UserPreference";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const authUser = await getCurrentUser();
    if (!authUser) {
      return NextResponse.json({ error: "Please log in.", code: "UNAUTHORIZED" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = HairAnalysisRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Invalid hair analysis request.",
          code: "VALIDATION_ERROR",
        },
        { status: 400 }
      );
    }

    const { sessionId, segmentationCoverage } = parsed.data;
    if (!mongoose.Types.ObjectId.isValid(sessionId)) {
      return NextResponse.json({ error: "Invalid sessionId.", code: "VALIDATION_ERROR" }, { status: 400 });
    }

    await connectDB();

    const [sessionDoc, consentDoc, prefDoc] = await Promise.all([
      AnalysisSession.findOne({ _id: sessionId, userId: authUser.id }),
      getActiveSessionConsent(authUser.id, sessionId),
      UserPreference.findOne({ userId: authUser.id }).lean(),
    ]);

    if (!sessionDoc) {
      return NextResponse.json({ error: "Analysis session not found.", code: "NOT_FOUND" }, { status: 404 });
    }

    if (!hasActiveProcessingConsent(consentDoc)) {
      return NextResponse.json(
        { error: "Active photo-processing consent is required for this session.", code: "CONSENT_REQUIRED" },
        { status: 403 }
      );
    }

    const profileData = buildHonestHairProfile({
      segmentationCoverage,
      userPrefs: prefDoc,
    });

    const hairDoc = await HairAnalysis.findOneAndUpdate(
      { sessionId: sessionDoc._id, userId: authUser.id },
      {
        $set: {
          segmentationCoverage: profileData.segmentationCoverage,
          cvObservations: profileData.cvObservations,
          userProvidedPreferences: profileData.userProvidedPreferences,
          aiEstimates: profileData.aiEstimates,
          wasCorrectedByUser: false,
          modelVersion: profileData.modelVersion,
        },
      },
      { upsert: true, new: true }
    );

    sessionDoc.hairAnalysisId = hairDoc._id;
    sessionDoc.status = "hair_analyzed";
    await sessionDoc.save();

    return NextResponse.json(
      {
        hairAnalysisId: hairDoc._id.toString(),
        ...profileData,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/analysis/hair error:", err);
    return NextResponse.json(
      { error: "Hair characteristic analysis failed. Please try again.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
