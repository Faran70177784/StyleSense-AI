import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireAdmin } from "@/lib/admin-auth";
import { recordAdminAudit } from "@/lib/admin-audit";
import { connectDB, isDatabaseConfigured } from "@/lib/db";
import { isCloudinaryConfigured } from "@/lib/cloudinary";
import { getSystemConfig } from "@/lib/system-config";
import { getTryOnCapabilities } from "@/lib/tryon-provider";
import {
  AdminAuditLog,
  AnalysisSession,
  AssistantThread,
  BarberCard,
  CelebrityLook,
  RateLimit,
  SalonPartner,
  Style,
  TryOnJob,
  User,
} from "@/models";

export const runtime = "nodejs";

function anonymizeRateLimitKey(rawKey: string): string {
  // Mask raw emails/IPs in rate-limit keys so no unnecessary PII is surfaced
  const parts = rawKey.split(":");
  if (parts.length >= 2) {
    const prefix = parts[0];
    const idPart = parts[1] || "";
    const masked =
      idPart.length > 6 ? `${idPart.slice(0, 3)}***${idPart.slice(-3)}` : "***";
    return `${prefix}:${masked}${parts.length > 2 ? `:${parts.slice(2).join(":")}` : ""}`;
  }
  return rawKey.slice(0, 12);
}

async function runLiveDiagnostics() {
  const checkedAt = new Date().toISOString();
  const dbStart = Date.now();
  await connectDB();
  let dbPingOk = false;
  if (mongoose.connection.db) {
    await mongoose.connection.db.admin().ping();
    dbPingOk = true;
  }
  const dbLatencyMs = Date.now() - dbStart;

  const now = new Date();
  const [
    usersCount,
    analysesCount,
    tryOnCount,
    threadsCount,
    cardsCount,
    stylesCount,
    celebsCount,
    salonsCount,
    auditCount,
    activeBuckets,
    sysConfig,
  ] = await Promise.all([
    User.countDocuments({}),
    AnalysisSession.countDocuments({}),
    TryOnJob.countDocuments({}),
    AssistantThread.countDocuments({}),
    BarberCard.countDocuments({}),
    Style.countDocuments({}),
    CelebrityLook.countDocuments({}),
    SalonPartner.countDocuments({}),
    AdminAuditLog.countDocuments({}),
    RateLimit.find({ expiresAt: { $gt: now } })
      .sort({ count: -1, expiresAt: -1 })
      .limit(30)
      .lean(),
    getSystemConfig({ bypassCache: true }),
  ]);

  const tryOnCaps = getTryOnCapabilities();
  const cloudflareConfigured = Boolean(
    process.env.CLOUDFLARE_ACCOUNT_ID?.trim() && process.env.CLOUDFLARE_API_TOKEN?.trim()
  );

  return {
    checkedAt,
    probes: {
      mongodb: {
        ok: dbPingOk && isDatabaseConfigured(),
        latencyMs: dbLatencyMs,
        collections: {
          users: usersCount,
          analyses: analysesCount,
          tryOnJobs: tryOnCount,
          assistantThreads: threadsCount,
          barberCards: cardsCount,
          styles: stylesCount,
          celebrities: celebsCount,
          salonPartners: salonsCount,
          auditLogs: auditCount,
        },
      },
      cloudflareLlm: {
        ok: cloudflareConfigured,
        model: "@cf/meta/llama-3.1-8b-instruct-fast",
        status: cloudflareConfigured ? "Configured & Ready" : "Deterministic Fallback",
      },
      fluxTryOn: {
        ok: tryOnCaps.providerConfigured && sysConfig.enableFluxTryOn,
        model: tryOnCaps.activeModelName || "@cf/black-forest-labs/flux-2-klein-4b",
        status:
          tryOnCaps.providerConfigured && sysConfig.enableFluxTryOn
            ? "Live Multi-Ref Ready"
            : tryOnCaps.providerConfigured
            ? "Paused via SystemConfig"
            : "Disabled by Env",
      },
      authJs: {
        ok: Boolean(process.env.AUTH_SECRET?.trim()),
        status: process.env.AUTH_SECRET?.trim() ? "AUTH_SECRET Active" : "Missing Secret",
      },
      cron: {
        ok: Boolean(process.env.CRON_SECRET?.trim()),
        status: process.env.CRON_SECRET?.trim() ? "CRON_SECRET Protected" : "Unconfigured",
      },
      optionalServices: {
        cloudinaryConfigured: isCloudinaryConfigured(),
        geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      },
    },
    rateLimitBuckets: activeBuckets.map((b) => ({
      id: b._id.toString(),
      keyPreview: anonymizeRateLimitKey(b.key),
      category: b.key.split(":")[0] || "general",
      count: b.count,
      expiresAt: b.expiresAt,
      remainingSec: Math.max(0, Math.round((new Date(b.expiresAt).getTime() - Date.now()) / 1000)),
    })),
  };
}

export async function GET() {
  const gate = await requireAdmin();
  if (gate.error) return gate.error;

  try {
    const payload = await runLiveDiagnostics();
    return NextResponse.json(payload);
  } catch (err) {
    console.error("GET /api/admin/health-probe error:", err);
    return NextResponse.json(
      { error: "Unable to run system diagnostics.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}

export async function POST() {
  const gate = await requireAdmin();
  if (gate.error) return gate.error;

  try {
    const payload = await runLiveDiagnostics();
    await recordAdminAudit({
      actorId: gate.user!.id,
      actorEmail: gate.user!.email,
      action: "run_live_diagnostics",
      targetType: "system_config",
      targetId: "health_probe",
      summary: `Ran live diagnostics probe (Atlas ${payload.probes.mongodb.latencyMs}ms, ${payload.rateLimitBuckets.length} active rate-limit buckets)`,
    });
    return NextResponse.json(payload);
  } catch (err) {
    console.error("POST /api/admin/health-probe error:", err);
    return NextResponse.json(
      { error: "Live diagnostics probe failed.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const gate = await requireAdmin();
  if (gate.error) return gate.error;

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: "Valid rate-limit bucket id is required.", code: "VALIDATION_ERROR" },
        { status: 400 }
      );
    }

    await connectDB();
    const deleted = await RateLimit.findByIdAndDelete(id).lean();
    if (!deleted) {
      return NextResponse.json(
        { error: "Rate-limit bucket not found or already expired.", code: "NOT_FOUND" },
        { status: 404 }
      );
    }

    await recordAdminAudit({
      actorId: gate.user!.id,
      actorEmail: gate.user!.email,
      action: "clear_rate_limit_bucket",
      targetType: "rate_limit",
      targetId: id,
      summary: `Cleared stuck rate-limit bucket (${anonymizeRateLimitKey(deleted.key)}, count=${deleted.count})`,
    });

    return NextResponse.json({ cleared: true, id });
  } catch (err) {
    console.error("DELETE /api/admin/health-probe error:", err);
    return NextResponse.json(
      { error: "Unable to clear rate-limit bucket.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
