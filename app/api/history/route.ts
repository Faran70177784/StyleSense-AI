import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { buildPrivateImageRoute } from "@/lib/cloudinary";
import { AnalysisSession } from "@/models/AnalysisSession";
import { SavedStyle } from "@/models/SavedStyle";
import { TryOnJob } from "@/models/TryOnJob";
import { Feedback } from "@/models/Feedback";

export async function GET(req: Request) {
  try {
    const authUser = await getCurrentUser();
    if (!authUser) {
      return NextResponse.json({ error: "Please log in.", code: "UNAUTHORIZED" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
    const limit = Math.min(25, Math.max(1, Number(searchParams.get("limit") ?? "10") || 10));
    const q = searchParams.get("q")?.trim() ?? "";
    const status = searchParams.get("status") ?? "";
    const faceShape = searchParams.get("faceShape") ?? "";

    await connectDB();

    const filter: Record<string, unknown> = { userId: authUser.id };
    if (status && status !== "all") {
      filter.status = status;
    }
    if (faceShape && faceShape !== "all") {
      filter.confirmedFaceShape = faceShape;
    }
    if (q) {
      filter.$or = [
        { confirmedFaceShape: { $regex: q, $options: "i" } },
        { topStyleName: { $regex: q, $options: "i" } },
      ];
    }

    const [
      total,
      sessions,
      totalAnalyses,
      savedStylesCount,
      favouriteTryOnsCount,
      feedbackCount,
      allShapes,
    ] = await Promise.all([
      AnalysisSession.countDocuments(filter),
      AnalysisSession.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      AnalysisSession.countDocuments({ userId: authUser.id }),
      SavedStyle.countDocuments({ userId: authUser.id }),
      TryOnJob.countDocuments({ userId: authUser.id, isFavourite: true }),
      Feedback.countDocuments({ userId: authUser.id }),
      AnalysisSession.find({ userId: authUser.id, confirmedFaceShape: { $exists: true, $ne: "" } })
        .select("confirmedFaceShape")
        .lean(),
    ]);

    const shapeCounts: Record<string, number> = {};
    for (const s of allShapes) {
      if (s.confirmedFaceShape) {
        shapeCounts[s.confirmedFaceShape] = (shapeCounts[s.confirmedFaceShape] ?? 0) + 1;
      }
    }
    const mostFrequentFaceShape =
      Object.entries(shapeCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

    return NextResponse.json({
      stats: {
        totalAnalyses,
        savedStylesCount,
        favouriteTryOnsCount,
        feedbackCount,
        mostFrequentFaceShape,
        shapeBreakdown: shapeCounts,
      },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      sessions: sessions.map((s) => ({
        id: s._id.toString(),
        sourceImageUrl: buildPrivateImageRoute("session", s._id.toString(), s.sourceImagePublicId),
        hasStoredImage: Boolean(s.sourceImagePublicId && s.sourceImagePublicId !== "ephemeral"),
        status: s.status,
        confirmedFaceShape: s.confirmedFaceShape ?? null,
        topStyleName: s.topStyleName ?? null,
        createdAt: s.createdAt,
      })),
    });
  } catch (err) {
    console.error("GET /api/history error:", err);
    return NextResponse.json(
      { error: "Unable to load analysis history.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
