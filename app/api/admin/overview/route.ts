import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireAdmin } from "@/lib/admin-auth";
import { connectDB, isDatabaseConfigured } from "@/lib/db";
import { getSystemConfig } from "@/lib/system-config";
import { isCloudinaryConfigured } from "@/lib/cloudinary";
import { getTryOnCapabilities } from "@/lib/tryon-provider";
import { ensureCelebritiesSeeded } from "@/lib/celebrity-service";
import {
  AdminAuditLog,
  AnalysisSession,
  AssistantThread,
  BarberCard,
  CelebrityLook,
  Feedback,
  Style,
  TryOnJob,
  User,
} from "@/models";

export const runtime = "nodejs";

export async function GET() {
  const gate = await requireAdmin();
  if (gate.error) return gate.error;

  try {
    const dbStart = Date.now();
    await connectDB();
    if (mongoose.connection.db) {
      await mongoose.connection.db.admin().ping();
    }
    const dbLatencyMs = Date.now() - dbStart;

    await ensureCelebritiesSeeded().catch(() => {});

    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [
      totalUsers,
      suspendedUsers,
      adminCount,
      totalAnalyses,
      recentAnalyses7d,
      feedbackTotal,
      feedbackAccurateCount,
      tryOnJobsTotal,
      fluxTryOnJobsTotal,
      recentTryOn7d,
      assistantThreadsTotal,
      activePublicQrCards,
      totalStyles,
      activeStyles,
      totalCelebrities,
      activeCelebrities,
      auditLogCount,
      faceShapeAgg,
      sysConfig,
    ] = await Promise.all([
      User.countDocuments({}),
      User.countDocuments({ status: "suspended" }),
      User.countDocuments({ role: "admin" }),
      AnalysisSession.countDocuments({}),
      AnalysisSession.countDocuments({ createdAt: { $gte: sevenDaysAgo } }),
      Feedback.countDocuments({}),
      Feedback.countDocuments({ wasAccurate: true }),
      TryOnJob.countDocuments({}),
      TryOnJob.countDocuments({ provider: "cloudflare-flux2-klein-4b" }),
      TryOnJob.countDocuments({ createdAt: { $gte: sevenDaysAgo } }),
      AssistantThread.countDocuments({}),
      BarberCard.countDocuments({ isPublicShared: true, shareToken: { $exists: true, $ne: null } }),
      Style.countDocuments({}),
      Style.countDocuments({ isActive: { $ne: false } }),
      CelebrityLook.countDocuments({}),
      CelebrityLook.countDocuments({ isActive: { $ne: false } }),
      AdminAuditLog.countDocuments({}),
      AnalysisSession.aggregate<{ _id: string; count: number }>([
        { $match: { confirmedFaceShape: { $exists: true, $nin: [null, ""] } } },
        { $group: { _id: "$confirmedFaceShape", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 6 },
      ]),
      getSystemConfig({ bypassCache: true }),
    ]);

    const accuracySatisfactionPct =
      feedbackTotal > 0 ? Math.round((feedbackAccurateCount / feedbackTotal) * 100) : null;

    const tryOnCaps = getTryOnCapabilities();
    const cloudflareConfigured = Boolean(
      process.env.CLOUDFLARE_ACCOUNT_ID?.trim() && process.env.CLOUDFLARE_API_TOKEN?.trim()
    );

    return NextResponse.json({
      kpis: {
        totalUsers,
        activeUsers: Math.max(0, totalUsers - suspendedUsers),
        suspendedUsers,
        adminCount,
        totalAnalyses,
        recentAnalyses7d,
        feedbackTotal,
        feedbackAccurateCount,
        accuracySatisfactionPct,
        tryOnJobsTotal,
        fluxTryOnJobsTotal,
        recentTryOn7d,
        assistantThreadsTotal,
        activePublicQrCards,
        totalStyles,
        activeStyles,
        totalCelebrities,
        activeCelebrities,
        auditLogCount,
      },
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
