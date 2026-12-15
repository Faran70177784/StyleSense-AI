import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { buildPrivateImageRoute } from "@/lib/cloudinary";
import { deleteRemoteAssetsReliably } from "@/lib/deletion-queue";
import { UpdateAnalysisCorrectionSchema } from "@/lib/validators";
import {
  AnalysisSession,
  FaceAnalysis,
  HairAnalysis,
  Recommendation,
  TryOnJob,
  Feedback,
  BarberCard,
} from "@/models";

export async function GET(_req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const authUser = await getCurrentUser();
    if (!authUser) {
      return NextResponse.json({ error: "Please log in.", code: "UNAUTHORIZED" }, { status: 401 });
    }

    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Analysis session not found.", code: "NOT_FOUND" }, { status: 404 });
    }

    await connectDB();

    const sessionDoc = await AnalysisSession.findOne({ _id: id, userId: authUser.id }).lean();
    if (!sessionDoc) {
      return NextResponse.json({ error: "Analysis session not found.", code: "NOT_FOUND" }, { status: 404 });
    }

    const [face, hair, recommendations, tryons, feedback] = await Promise.all([
      FaceAnalysis.findOne({ sessionId: id, userId: authUser.id }).lean(),
      HairAnalysis.findOne({ sessionId: id, userId: authUser.id }).lean(),
      Recommendation.find({ sessionId: id, userId: authUser.id }).populate("items.styleId").lean(),
      TryOnJob.find({ sessionId: id, userId: authUser.id }).sort({ createdAt: -1 }).lean(),
      Feedback.find({ sessionId: id, userId: authUser.id }).sort({ createdAt: -1 }).lean(),
    ]);

    return NextResponse.json({
      session: {
        id: sessionDoc._id.toString(),
        sourceImageUrl: buildPrivateImageRoute(
          "session",
          sessionDoc._id.toString(),
          sessionDoc.sourceImagePublicId
        ),
        hasStoredImage: Boolean(
          sessionDoc.sourceImagePublicId && sessionDoc.sourceImagePublicId !== "ephemeral"
        ),
        status: sessionDoc.status,
        confirmedFaceShape: sessionDoc.confirmedFaceShape ?? null,
        topStyleName: sessionDoc.topStyleName ?? null,
        createdAt: sessionDoc.createdAt,
      },
      faceAnalysis: face ? { ...face, _id: face._id.toString() } : null,
      hairAnalysis: hair ? { ...hair, _id: hair._id.toString() } : null,
      recommendations,
      tryOns: tryons.map((t) => ({
        ...t,
        _id: t._id.toString(),
        resultImageUrl: buildPrivateImageRoute("tryon", t._id.toString(), t.resultImagePublicId),
      })),
      feedback: feedback.map((f) => ({ ...f, _id: f._id.toString() })),
    });
  } catch (err) {
    console.error("GET /api/analysis/[id] error:", err);
    return NextResponse.json(
      { error: "Unable to load analysis session.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const authUser = await getCurrentUser();
    if (!authUser) {
      return NextResponse.json({ error: "Please log in.", code: "UNAUTHORIZED" }, { status: 401 });
    }

    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Analysis session not found.", code: "NOT_FOUND" }, { status: 404 });
    }

    const body = await req.json();
    const parsed = UpdateAnalysisCorrectionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid correction data.", code: "VALIDATION_ERROR" },
        { status: 400 }
      );
    }

    await connectDB();

    const sessionDoc = await AnalysisSession.findOne({ _id: id, userId: authUser.id });
    if (!sessionDoc) {
      return NextResponse.json({ error: "Analysis session not found.", code: "NOT_FOUND" }, { status: 404 });
    }

    if (parsed.data.confirmedFaceShape) {
      sessionDoc.confirmedFaceShape = parsed.data.confirmedFaceShape;
      await FaceAnalysis.findOneAndUpdate(
        { sessionId: id, userId: authUser.id },
        { $set: { userCorrectedFaceShape: parsed.data.confirmedFaceShape } }
      );
    }

    if (parsed.data.confirmedHair) {
      await HairAnalysis.findOneAndUpdate(
        { sessionId: id, userId: authUser.id },
        { $set: { userConfirmed: parsed.data.confirmedHair, wasCorrectedByUser: true } }
      );
    }

    sessionDoc.status = "confirmed";
    await sessionDoc.save();

    return NextResponse.json({
      sessionId: sessionDoc._id.toString(),
      status: sessionDoc.status,
      confirmedFaceShape: sessionDoc.confirmedFaceShape ?? null,
    });
  } catch (err) {
    console.error("PATCH /api/analysis/[id] error:", err);
    return NextResponse.json(
      { error: "Unable to save corrections.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}

export async function DELETE(_req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const authUser = await getCurrentUser();
    if (!authUser) {
      return NextResponse.json({ error: "Please log in.", code: "UNAUTHORIZED" }, { status: 401 });
    }

    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Analysis session not found.", code: "NOT_FOUND" }, { status: 404 });
    }

    await connectDB();

    const sessionDoc = await AnalysisSession.findOne({ _id: id, userId: authUser.id }).lean();
    if (!sessionDoc) {
      return NextResponse.json({ error: "Analysis session not found.", code: "NOT_FOUND" }, { status: 404 });
    }

    const tryons = await TryOnJob.find({ sessionId: id, userId: authUser.id })
      .select("resultImagePublicId")
      .lean();

    const publicIds = [
      sessionDoc.sourceImagePublicId,
      ...tryons.map((t) => t.resultImagePublicId),
    ];

    const remoteDeletion = await deleteRemoteAssetsReliably(publicIds, "analysis_delete");

    if (!remoteDeletion.safeToDeleteLocalReferences) {
      return NextResponse.json(
        {
          deleted: false,
          error:
            "Remote image deletion failed and could not be queued for retry. Local analysis records were preserved so deletion can be retried safely.",
          code: "REMOTE_DELETION_UNTRACKED",
          remoteDeletionStatus: remoteDeletion.remoteDeletionStatus,
          untrackedCount: remoteDeletion.untrackedFailedPublicIds.length,
        },
        { status: 503 }
      );
    }

    // Delete analysis-owned records.
    // Policy: BarberCards are preserved as standalone user cards (sessionId disassociated);
    // ConsentRecords are preserved for auditability until full account deletion.
    await Promise.all([
      BarberCard.updateMany({ sessionId: id, userId: authUser.id }, { $unset: { sessionId: "" } }),
      Feedback.deleteMany({ sessionId: id, userId: authUser.id }),
      TryOnJob.deleteMany({ sessionId: id, userId: authUser.id }),
      Recommendation.deleteMany({ sessionId: id, userId: authUser.id }),
      HairAnalysis.deleteMany({ sessionId: id, userId: authUser.id }),
      FaceAnalysis.deleteMany({ sessionId: id, userId: authUser.id }),
      AnalysisSession.deleteOne({ _id: id, userId: authUser.id }),
    ]);

    return NextResponse.json(
      {
        deleted: true,
        remoteDeletionStatus: remoteDeletion.remoteDeletionStatus,
        allRemoteAssetsDeleted: remoteDeletion.allDeleted,
        queuedRemoteRetries: remoteDeletion.queuedForRetryCount,
      },
      { status: remoteDeletion.allDeleted ? 200 : 202 }
    );
  } catch (err) {
    console.error("DELETE /api/analysis/[id] error:", err);
    return NextResponse.json(
      { error: "Unable to delete analysis session.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
