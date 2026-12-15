import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { CONSENT_VERSION } from "@/lib/consent";
import { deleteRemoteAssetsReliably } from "@/lib/deletion-queue";
import { ConsentSchema } from "@/lib/validators";
import { ConsentRecord } from "@/models/ConsentRecord";
import { AnalysisSession } from "@/models/AnalysisSession";
import { TryOnJob } from "@/models/TryOnJob";
import { User } from "@/models/User";

export async function GET(req: Request) {
  try {
    const authUser = await getCurrentUser();
    if (!authUser) {
      return NextResponse.json({ error: "Please log in.", code: "UNAUTHORIZED" }, { status: 401 });
    }
    await connectDB();

    const url = new URL(req.url);
    const sessionId = url.searchParams.get("sessionId");
    const filter: Record<string, unknown> = { userId: authUser.id };
    if (sessionId) {
      if (!mongoose.Types.ObjectId.isValid(sessionId)) {
        return NextResponse.json({ error: "Invalid sessionId.", code: "VALIDATION_ERROR" }, { status: 400 });
      }
      filter.sessionId = sessionId;
    }

    const records = await ConsentRecord.find(filter)
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();
    return NextResponse.json({ records });
  } catch (err) {
    console.error("GET /api/consent error:", err);
    return NextResponse.json({ error: "Unable to load consent records.", code: "INTERNAL_ERROR" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const authUser = await getCurrentUser();
    if (!authUser) {
      return NextResponse.json({ error: "Please log in.", code: "UNAUTHORIZED" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = ConsentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid consent payload.", code: "VALIDATION_ERROR" },
        { status: 400 }
      );
    }

    if (!parsed.data.processForAnalysis) {
      return NextResponse.json(
        {
          error: "Explicit photo-processing consent is required to create a consent authorization.",
          code: "CONSENT_REQUIRED",
        },
        { status: 400 }
      );
    }

    await connectDB();

    let verifiedSessionId: mongoose.Types.ObjectId | undefined;
    if (parsed.data.sessionId) {
      if (!mongoose.Types.ObjectId.isValid(parsed.data.sessionId)) {
        return NextResponse.json({ error: "Invalid sessionId.", code: "VALIDATION_ERROR" }, { status: 400 });
      }
      const ownedSession = await AnalysisSession.findOne({
        _id: parsed.data.sessionId,
        userId: authUser.id,
      })
        .select("_id")
        .lean();
      if (!ownedSession) {
        return NextResponse.json(
          { error: "Analysis session not found for this user.", code: "NOT_FOUND" },
          { status: 404 }
        );
      }
      verifiedSessionId = ownedSession._id;
    }

    const record = await ConsentRecord.create({
      userId: authUser.id,
      sessionId: verifiedSessionId,
      processForAnalysis: parsed.data.processForAnalysis,
      storeImageForHistory: parsed.data.storeImageForHistory === true,
      externalGenerativePreview: parsed.data.externalGenerativePreview === true,
      academicEvaluationUse: parsed.data.academicEvaluationUse === true,
      consentVersion: CONSENT_VERSION,
    });

    await User.findByIdAndUpdate(authUser.id, {
      $set: { photoConsentAccepted: true, photoConsentAt: new Date() },
    });

    return NextResponse.json(
      {
        consentId: record._id.toString(),
        sessionId: verifiedSessionId?.toString() ?? null,
        consentVersion: record.consentVersion,
        storeImageForHistory: record.storeImageForHistory,
        externalGenerativePreview: record.externalGenerativePreview,
        academicEvaluationUse: record.academicEvaluationUse,
        saved: true,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/consent error:", err);
    return NextResponse.json({ error: "Unable to record consent.", code: "INTERNAL_ERROR" }, { status: 500 });
  }
}

/**
 * DELETE /api/consent
 * Withdraws active processing & external-AI consent for the authenticated user.
 * Clearly distinguishes withdrawing future consent from deleting previously stored photos:
 * pass `?deleteStoredPhotos=true` to also delete previously stored Cloudinary portraits/try-ons.
 */
export async function DELETE(req: Request) {
  try {
    const authUser = await getCurrentUser();
    if (!authUser) {
      return NextResponse.json({ error: "Please log in.", code: "UNAUTHORIZED" }, { status: 401 });
    }

    const url = new URL(req.url);
    const deleteStoredPhotos = url.searchParams.get("deleteStoredPhotos") === "true";

    await connectDB();

    await Promise.all([
      ConsentRecord.updateMany(
        { userId: authUser.id, withdrawnAt: { $exists: false } },
        { $set: { withdrawnAt: new Date() } }
      ),
      User.findByIdAndUpdate(authUser.id, {
        $set: { photoConsentAccepted: false },
      }),
    ]);

    if (!deleteStoredPhotos) {
      return NextResponse.json({
        withdrawn: true,
        storedPhotosDeleted: false,
        note: "Future processing and external generative preview consents have been withdrawn. Previously stored photos remain in History until you delete them individually or request photo deletion.",
      });
    }

    const [sessions, tryons] = await Promise.all([
      AnalysisSession.find({ userId: authUser.id }).select("sourceImagePublicId").lean(),
      TryOnJob.find({ userId: authUser.id }).select("resultImagePublicId").lean(),
    ]);

    const publicIds = [
      ...sessions.map((s) => s.sourceImagePublicId),
      ...tryons.map((t) => t.resultImagePublicId),
    ];

    const remoteDeletion = await deleteRemoteAssetsReliably(publicIds, "consent_withdrawal");

    if (!remoteDeletion.safeToDeleteLocalReferences) {
      return NextResponse.json(
        {
          withdrawn: true,
          storedPhotosDeleted: false,
          error:
            "Processing consent was withdrawn, but remote photo deletion failed and could not be queued for retry. Photo references were preserved so you can retry deletion safely.",
          code: "REMOTE_DELETION_UNTRACKED",
          remoteDeletionStatus: remoteDeletion.remoteDeletionStatus,
          untrackedCount: remoteDeletion.untrackedFailedPublicIds.length,
        },
        { status: 503 }
      );
    }

    await Promise.all([
      AnalysisSession.updateMany(
        { userId: authUser.id },
        { $set: { sourceImageUrl: "ephemeral://deleted", sourceImagePublicId: "ephemeral" } }
      ),
      TryOnJob.updateMany(
        { userId: authUser.id },
        { $set: { resultImageUrl: "", resultImagePublicId: "ephemeral" } }
      ),
    ]);

    return NextResponse.json(
      {
        withdrawn: true,
        storedPhotosDeleted: true,
        remoteDeletionStatus: remoteDeletion.remoteDeletionStatus,
        allRemoteAssetsDeleted: remoteDeletion.allDeleted,
        queuedRemoteRetries: remoteDeletion.queuedForRetryCount,
      },
      { status: remoteDeletion.allDeleted ? 200 : 202 }
    );
  } catch (err) {
    console.error("DELETE /api/consent error:", err);
    return NextResponse.json({ error: "Unable to withdraw consent.", code: "INTERNAL_ERROR" }, { status: 500 });
  }
}
