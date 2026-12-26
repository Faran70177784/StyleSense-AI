import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireAdmin } from "@/lib/admin-auth";
import { connectDB, isDatabaseConfigured } from "@/lib/db";
import { getSystemConfig } from "@/lib/system-config";
import { isCloudinaryConfigured } from "@/lib/cloudinary";
import { getTryOnCapabilities } from "@/lib/tryon-provider";
import { ensureCelebritiesSeeded } from "@/lib/celebrity-service";
import { ensureSalonsSeeded } from "@/lib/salons-seed";
import {
  AdminAuditLog,
  AnalysisSession,
  AssistantThread,
  BarberCard,
  CelebrityLook,
  Feedback,
  SalonPartner,
  Style,
  TryOnJob,
  User,
} from "@/models";

export const runtime = "nodejs";

type RangeKey = "7d" | "30d" | "90d" | "all";

function resolveRangeStart(range: RangeKey): { start: Date | null; days: number } {
  const now = Date.now();
  if (range === "7d") return { start: new Date(now - 7 * 86_400_000), days: 7 };
  if (range === "30d") return { start: new Date(now - 30 * 86_400_000), days: 30 };
  if (range === "90d") return { start: new Date(now - 90 * 86_400_000), days: 90 };
  return { start: null, days: 30 };
}

function buildDateBuckets(days: number): string[] {
  const bucketCount = Math.min(days, 30);
  const out: string[] = [];
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  for (let i = bucketCount - 1; i >= 0; i--) {
    const d = new Date(today.getTime() - i * 86_400_000);
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

export async function GET(req: Request) {
  const gate = await requireAdmin();
  if (gate.error) return gate.error;

  try {
    const { searchParams } = new URL(req.url);
    const rawRange = (searchParams.get("range") || "30d").toLowerCase();
    const range: RangeKey =
      rawRange === "7d" || rawRange === "30d" || rawRange === "90d" || rawRange === "all"
        ? rawRange
        : "30d";
    const { start, days } = resolveRangeStart(range);
    const dateFilter = start ? { createdAt: { $gte: start } } : {};

    const dbStart = Date.now();
    await connectDB();
    if (mongoose.connection.db) {
      await mongoose.connection.db.admin().ping();
    }
    const dbLatencyMs = Date.now() - dbStart;

    await ensureCelebritiesSeeded().catch(() => {});
    await ensureSalonsSeeded().catch(() => {});

    const trendStart = new Date(Date.now() - Math.min(days, 30) * 86_400_000);

    const [
      totalUsers,
      newUsersInRange,
      suspendedUsers,
      adminCount,
      totalAnalyses,
      analysesInRange,
      feedbackTotal,
      feedbackAccurateCount,
      tryOnJobsTotal,
      fluxTryOnJobsTotal,
      fluxCompleted,
      fluxFailed,
      tryOnsInRange,
      tryOnAutoCount,
      tryOnManualCount,
      tryOnCelebrityCount,
      assistantThreadsTotal,
      assistantMsgAgg,
      assistantCloudflareThreads,
      activePublicQrCards,
      totalStyles,
      activeStyles,
      totalCelebrities,
      activeCelebrities,
      auditLogCount,
      faceShapeAgg,
      dailyAnalysesAgg,
      dailyTryOnsAgg,
      dailySignupsAgg,
      recentEvents,
      sysConfig,
      salonApprovedCount,
      salonPendingCount,
      salonClicksAgg,
    ] = await Promise.all([
      User.countDocuments({}),
      User.countDocuments(dateFilter),
      User.countDocuments({ status: "suspended" }),
      User.countDocuments({ role: "admin" }),
      AnalysisSession.countDocuments({}),
      AnalysisSession.countDocuments(dateFilter),
      Feedback.countDocuments(dateFilter),
      Feedback.countDocuments({ ...dateFilter, wasAccurate: true }),
      TryOnJob.countDocuments({}),
      TryOnJob.countDocuments({ provider: "cloudflare-flux2-klein-4b" }),
      TryOnJob.countDocuments({ provider: "cloudflare-flux2-klein-4b", status: "completed" }),
      TryOnJob.countDocuments({ provider: "cloudflare-flux2-klein-4b", status: "failed" }),
      TryOnJob.countDocuments(dateFilter),
      TryOnJob.countDocuments({ ...dateFilter, selectionMode: "auto" }),
      TryOnJob.countDocuments({ ...dateFilter, selectionMode: "manual" }),
      TryOnJob.countDocuments({ ...dateFilter, celebritySlug: { $exists: true, $nin: [null, ""] } }),
      AssistantThread.countDocuments({}),
      AssistantThread.aggregate<{ totalMsgs: number }>([
        { $project: { count: { $size: { $ifNull: ["$messages", []] } } } },
        { $group: { _id: null, totalMsgs: { $sum: "$count" } } },
      ]),
      AssistantThread.countDocuments({ modelUsed: { $regex: /llama|gemma|glm|cloudflare|gemini/i } }),
      BarberCard.countDocuments({ isPublicShared: true, shareToken: { $exists: true, $ne: null } }),
      Style.countDocuments({}),
      Style.countDocuments({ isActive: { $ne: false } }),
      CelebrityLook.countDocuments({}),
      CelebrityLook.countDocuments({ isActive: { $ne: false } }),
      AdminAuditLog.countDocuments({}),
      AnalysisSession.aggregate<{ _id: string; count: number }>([
        { $match: { ...dateFilter, confirmedFaceShape: { $exists: true, $nin: [null, ""] } } },
        { $group: { _id: "$confirmedFaceShape", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 6 },
      ]),
      AnalysisSession.aggregate<{ _id: string; count: number }>([
        { $match: { createdAt: { $gte: trendStart } } },
        { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, count: { $sum: 1 } } },
      ]),
      TryOnJob.aggregate<{ _id: string; count: number }>([
        { $match: { createdAt: { $gte: trendStart } } },
        { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, count: { $sum: 1 } } },
      ]),
      User.aggregate<{ _id: string; count: number }>([
        { $match: { createdAt: { $gte: trendStart } } },
        { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, count: { $sum: 1 } } },
      ]),
      AdminAuditLog.find({})
        .sort({ createdAt: -1 })
        .limit(8)
        .select("_id actorEmail action targetType targetId summary createdAt")
        .lean(),
      getSystemConfig({ bypassCache: true }),
      SalonPartner.countDocuments({ status: "approved" }),
      SalonPartner.countDocuments({ status: "pending" }),
      SalonPartner.aggregate<{ totalClicks: number }>([
        { $group: { _id: null, totalClicks: { $sum: "$outboundClicks" } } },
      ]),
    ]);

    const accuracySatisfactionPct =
      feedbackTotal > 0 ? Math.round((feedbackAccurateCount / feedbackTotal) * 100) : null;
    const assistantMessagesTotal = assistantMsgAgg[0]?.totalMsgs ?? 0;

    const aMap = new Map(dailyAnalysesAgg.map((r) => [r._id, r.count]));
    const tMap = new Map(dailyTryOnsAgg.map((r) => [r._id, r.count]));
    const sMap = new Map(dailySignupsAgg.map((r) => [r._id, r.count]));
    const usageTrend = buildDateBuckets(days).map((date) => ({
      date,
      analyses: aMap.get(date) ?? 0,
      tryOns: tMap.get(date) ?? 0,
      signups: sMap.get(date) ?? 0,
    }));

    const tryOnCaps = getTryOnCapabilities();
    const cloudflareConfigured = Boolean(
      process.env.CLOUDFLARE_ACCOUNT_ID?.trim() && process.env.CLOUDFLARE_API_TOKEN?.trim()
    );

    const onDeviceTryOns = Math.max(
      0,
      tryOnsInRange - tryOnAutoCount - tryOnManualCount - tryOnCelebrityCount
    );

    return NextResponse.json({
      range,
      syncedAt: new Date().toISOString(),
      environment: process.env.VERCEL_ENV || process.env.NODE_ENV || "development",
      kpis: {
        totalUsers,
        newUsersInRange,
        activeUsers: Math.max(0, totalUsers - suspendedUsers),
        suspendedUsers,
        adminCount,
        totalAnalyses,
        analysesInRange,
        recentAnalyses7d: analysesInRange,
        feedbackTotal,
        feedbackAccurateCount,
        accuracySatisfactionPct,
        tryOnJobsTotal,
        fluxTryOnJobsTotal,
        tryOnsInRange,
        recentTryOn7d: tryOnsInRange,
        assistantThreadsTotal,
        assistantMessagesTotal,
        activePublicQrCards,
        totalStyles,
        activeStyles,
        totalCelebrities,
        activeCelebrities,
        auditLogCount,
        approvedSalons: salonApprovedCount,
        pendingSalonApplications: salonPendingCount,
        salonOutboundClicks: salonClicksAgg[0]?.totalClicks ?? 0,
      },
      charts: {
        usageTrend,
        faceShapeBreakdown: faceShapeAgg.map((row) => ({
          shape: row._id,
          count: row.count,
        })),
        tryOnModeBreakdown: {
          auto: tryOnAutoCount,
          manual: tryOnManualCount,
          celebrity: tryOnCelebrityCount,
          onDevice: onDeviceTryOns,
        },
        aiQualitySplit: {
          cloudflareLlmThreads: assistantCloudflareThreads,
          fallbackThreads: Math.max(0, assistantThreadsTotal - assistantCloudflareThreads),
          fluxCompleted,
          fluxFailed,
          fluxSuccessRatePct:
            fluxCompleted + fluxFailed > 0
              ? Math.round((fluxCompleted / (fluxCompleted + fluxFailed)) * 100)
              : 100,
          feedbackAccurate: feedbackAccurateCount,
          feedbackInaccurate: Math.max(0, feedbackTotal - feedbackAccurateCount),
        },
      },
      recentEvents: recentEvents.map((e) => ({
        id: e._id.toString(),
        actorEmail: e.actorEmail,
        action: e.action,
        targetType: e.targetType,
        targetId: e.targetId,
        summary: e.summary,
        createdAt: e.createdAt,
      })),
      readiness: {
        databaseConfigured: isDatabaseConfigured(),
        databaseConnected: true,
        databaseLatencyMs: dbLatencyMs,
        cloudflareAiConfigured: cloudflareConfigured,
        fluxTryOnProviderConfigured: tryOnCaps.providerConfigured,
        fluxTryOnFlagEnabled: sysConfig.enableFluxTryOn,
        cloudinaryConfigured: isCloudinaryConfigured(),
        geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
        cronConfigured: Boolean(process.env.CRON_SECRET?.trim()),
        authSecretConfigured: Boolean(process.env.AUTH_SECRET?.trim()),
      },
      activity: {
        faceShapeBreakdown: faceShapeAgg.map((row) => ({
          shape: row._id,
          count: row.count,
        })),
      },
      config: sysConfig,
    });
  } catch (err) {
    console.error("GET /api/admin/overview error:", err);
    return NextResponse.json(
      { error: "Unable to load admin telemetry.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
