import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";
import { recordAdminAudit } from "@/lib/admin-audit";
import { connectDB } from "@/lib/db";
import { getDailyQuotaUsage } from "@/lib/rate-limit";
import { getSystemConfig } from "@/lib/system-config";
import { todayDateKey } from "@/lib/utils";
import { AnalysisSession, AssistantThread, BarberCard, RateLimit, TryOnJob, User } from "@/models";

export const runtime = "nodejs";

const UserSupportActionSchema = z
  .object({
    action: z.enum(["reset_quota", "revoke_all_qr"]),
  })
  .strict();

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const gate = await requireAdmin();
  if (gate.error) return gate.error;

  const { id } = await context.params;
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid user id.", code: "VALIDATION_ERROR" }, { status: 400 });
  }

  try {
    await connectDB();
    const user = await User.findById(id)
      .select("_id name email role status createdAt photoConsentAccepted")
      .lean();
    if (!user) {
      return NextResponse.json({ error: "User not found.", code: "NOT_FOUND" }, { status: 404 });
    }

    const sysConfig = await getSystemConfig();

    const [analysisCount, barberCardCount, tryOnCount, assistantThreadsCount, activeQrCards, tryOnQuota, assistantQuota] =
      await Promise.all([
        AnalysisSession.countDocuments({ userId: id }),
        BarberCard.countDocuments({ userId: id }),
        TryOnJob.countDocuments({ userId: id }),
        AssistantThread.countDocuments({ userId: id }),
        BarberCard.find({
          userId: id,
          isPublicShared: true,
          shareToken: { $exists: true, $ne: null },
        })
          .select("_id title hairstyleName shareToken sharedAt")
          .lean(),
        getDailyQuotaUsage(id, "tryon", sysConfig.tryOnDailyQuota),
        getDailyQuotaUsage(id, "assistant", sysConfig.assistantDailyQuota),
      ]);

    return NextResponse.json({
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status ?? "active",
        photoConsentAccepted: Boolean(user.photoConsentAccepted),
        createdAt: user.createdAt,
      },
      metrics: {
        analysisCount,
        barberCardCount,
        tryOnCount,
        assistantThreadsCount,
        activeQrCount: activeQrCards.length,
      },
      quotasToday: {
        tryOn: tryOnQuota,
        assistant: assistantQuota,
      },
      activeQrCards: activeQrCards.map((c) => ({
        id: c._id.toString(),
        title: c.title || c.hairstyleName,
        shareTokenPreview: c.shareToken ? `${c.shareToken.slice(0, 8)}...` : "",
        sharedAt: c.sharedAt ?? null,
      })),
    });
  } catch (err) {
    console.error("GET /api/admin/users/[id] error:", err);
    return NextResponse.json(
      { error: "Unable to inspect user profile.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const gate = await requireAdmin();
  if (gate.error) return gate.error;

  const { id } = await context.params;
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid user id.", code: "VALIDATION_ERROR" }, { status: 400 });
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

  const parsed = UserSupportActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid user support action.", code: "VALIDATION_ERROR" },
      { status: 400 }
    );
  }

  try {
    await connectDB();
    const user = await User.findById(id).select("_id email name").lean();
    if (!user) {
      return NextResponse.json({ error: "User not found.", code: "NOT_FOUND" }, { status: 404 });
    }

    if (parsed.data.action === "reset_quota") {
      const dateKey = todayDateKey();
      const keys = [
        `quota:tryon:${id}:${dateKey}`,
        `quota:assistant:${id}:${dateKey}`,
        `quota:analysis:${id}:${dateKey}`,
        `quota:color_preview:${id}:${dateKey}`,
      ];
      const del = await RateLimit.deleteMany({ key: { $in: keys } });

      await recordAdminAudit({
        actorId: gate.user!.id,
        actorEmail: gate.user!.email,
        action: "reset_user_daily_quota",
        targetType: "user",
        targetId: id,
        summary: `Reset today's daily quotas for ${user.email} (${del.deletedCount} bucket(s) cleared)`,
        changesSummary: `Cleared quota buckets for ${dateKey}`,
      });

      return NextResponse.json({
        ok: true,
        action: "reset_quota",
        clearedCount: del.deletedCount,
      });
    }

    // revoke_all_qr
    const res = await BarberCard.updateMany(
      { userId: id, isPublicShared: true },
      { $set: { isPublicShared: false }, $unset: { shareToken: 1, sharedAt: 1 } }
    );

    await recordAdminAudit({
      actorId: gate.user!.id,
      actorEmail: gate.user!.email,
      action: "revoke_user_all_qr_cards",
      targetType: "user",
      targetId: id,
      summary: `Revoked all public QR Barber Cards for ${user.email} (${res.modifiedCount} card(s) revoked)`,
      changesSummary: `isPublicShared: true -> false (${res.modifiedCount} cards)`,
    });

    return NextResponse.json({
      ok: true,
      action: "revoke_all_qr",
      revokedCount: res.modifiedCount,
    });
  } catch (err) {
    console.error("POST /api/admin/users/[id] error:", err);
    return NextResponse.json(
      { error: "Unable to execute user support action.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
