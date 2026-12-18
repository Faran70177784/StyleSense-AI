import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { deleteRemoteAssetsReliably } from "@/lib/deletion-queue";
import {
  DAILY_ANALYSIS_LIMIT,
  DAILY_TRYON_LIMIT,
  DAILY_COLOR_PREVIEW_SAVE_LIMIT,
} from "@/lib/rate-limit";
import { todayDateKey } from "@/lib/utils";
import { UpdateProfileSchema } from "@/lib/validators";
import {
  User,
  UserPreference,
  AnalysisSession,
  FaceAnalysis,
  HairAnalysis,
  Recommendation,
  TryOnJob,
  SavedStyle,
  Feedback,
  BarberCard,
  ConsentRecord,
  AssistantThread,
  RoutineLog,
} from "@/models";

export async function GET() {
  try {
    const authUser = await getCurrentUser();
    if (!authUser) {
      return NextResponse.json({ error: "Please log in.", code: "UNAUTHORIZED" }, { status: 401 });
    }

    await connectDB();
    const user = await User.findById(authUser.id).lean();
    if (!user) {
      return NextResponse.json({ error: "Account not found.", code: "NOT_FOUND" }, { status: 404 });
    }

    const prefs = await UserPreference.findOneAndUpdate(
      { userId: authUser.id },
      { $setOnInsert: { userId: authUser.id } },
      { upsert: true, new: true }
    ).lean();

    const today = todayDateKey();
    const sameDay = user.dailyQuota?.dateKey === today;

    return NextResponse.json({
      profile: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        photoConsentAccepted: user.photoConsentAccepted,
        photoConsentAt: user.photoConsentAt ?? null,
        dailyQuota: {
          dateKey: today,
          analysisUsed: sameDay ? user.dailyQuota.analysisCount : 0,
          analysisLimit: DAILY_ANALYSIS_LIMIT,
          colorPreviewUsed: sameDay ? user.dailyQuota.colorPreviewCount ?? 0 : 0,
          colorPreviewLimit: DAILY_COLOR_PREVIEW_SAVE_LIMIT,
          tryOnUsed: sameDay ? user.dailyQuota.tryOnCount : 0,
          tryOnLimit: DAILY_TRYON_LIMIT,
        },
        preferences: {
          groomingCategory: prefs.groomingCategory,
          genderFocus:
            prefs.genderFocus ??
            (prefs.groomingCategory === "women_hair" ? "womens" : "mens"),
          preferredLength: prefs.preferredLength ?? "open",
          hairTexture: prefs.hairTexture ?? "unknown",
          hairDensity: prefs.hairDensity ?? "unknown",
          maintenanceLevel: prefs.maintenanceLevel,
          styleVibe: prefs.styleVibe,
          beardPreference: prefs.beardPreference,
          desiredOutcome: prefs.desiredOutcome ?? "",
          onboardingCompleted: prefs.onboardingCompleted ?? false,
          preferredLanguage: prefs.preferredLanguage,
        },
      },
    });
  } catch (err) {
    console.error("GET /api/profile error:", err);
    return NextResponse.json(
      { error: "Unable to load profile.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const authUser = await getCurrentUser();
    if (!authUser) {
      return NextResponse.json({ error: "Please log in.", code: "UNAUTHORIZED" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = UpdateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid profile update.", code: "VALIDATION_ERROR" },
        { status: 400 }
      );
    }

    await connectDB();

    const userUpdate: Record<string, unknown> = {};
    if (parsed.data.name !== undefined) userUpdate.name = parsed.data.name;
    if (parsed.data.photoConsentAccepted !== undefined) {
      userUpdate.photoConsentAccepted = parsed.data.photoConsentAccepted;
      if (parsed.data.photoConsentAccepted) {
        userUpdate.photoConsentAt = new Date();
      }
    }

    if (Object.keys(userUpdate).length > 0) {
      await User.findByIdAndUpdate(authUser.id, { $set: userUpdate });
    }

    if (parsed.data.preferences) {
      await UserPreference.findOneAndUpdate(
        { userId: authUser.id },
        { $set: parsed.data.preferences },
        { upsert: true, new: true }
      );
    }

    return GET();
  } catch (err) {
    console.error("PATCH /api/profile error:", err);
    return NextResponse.json(
      { error: "Unable to update profile.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  try {
    const authUser = await getCurrentUser();
    if (!authUser) {
      return NextResponse.json({ error: "Please log in.", code: "UNAUTHORIZED" }, { status: 401 });
    }

    await connectDB();

    // Delete all uploaded images from Cloudinary first
    const [sessions, tryons] = await Promise.all([
      AnalysisSession.find({ userId: authUser.id }).select("sourceImagePublicId").lean(),
      TryOnJob.find({ userId: authUser.id }).select("resultImagePublicId").lean(),
    ]);

    const publicIds = [
      ...sessions.map((s) => s.sourceImagePublicId),
      ...tryons.map((t) => t.resultImagePublicId),
    ];

    const remoteDeletion = await deleteRemoteAssetsReliably(publicIds, "account_delete");

    if (!remoteDeletion.safeToDeleteLocalReferences) {
      return NextResponse.json(
        {
          deleted: false,
          error:
            "Remote photo deletion failed and could not be recorded in the retry queue. Your account records were preserved so no remote photos are orphaned; please retry account deletion shortly.",
          code: "REMOTE_DELETION_UNTRACKED",
          remoteDeletionStatus: remoteDeletion.remoteDeletionStatus,
          untrackedCount: remoteDeletion.untrackedFailedPublicIds.length,
        },
        { status: 503 }
      );
    }

    // Cascade delete all MongoDB records owned by this user
    await Promise.all([
      AssistantThread.deleteMany({ userId: authUser.id }),
      RoutineLog.deleteMany({ userId: authUser.id }),
      ConsentRecord.deleteMany({ userId: authUser.id }),
      BarberCard.deleteMany({ userId: authUser.id }),
      Feedback.deleteMany({ userId: authUser.id }),
      SavedStyle.deleteMany({ userId: authUser.id }),
      TryOnJob.deleteMany({ userId: authUser.id }),
      Recommendation.deleteMany({ userId: authUser.id }),
      HairAnalysis.deleteMany({ userId: authUser.id }),
      FaceAnalysis.deleteMany({ userId: authUser.id }),
      AnalysisSession.deleteMany({ userId: authUser.id }),
      UserPreference.deleteMany({ userId: authUser.id }),
      User.findByIdAndDelete(authUser.id),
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
    console.error("DELETE /api/profile error:", err);
    return NextResponse.json(
      { error: "Unable to delete account.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
