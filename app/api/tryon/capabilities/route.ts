import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { getCurrentUser } from "@/lib/auth";
import { getActiveSessionConsent, hasActiveExternalTryOnConsent, hasActiveStorageConsent } from "@/lib/consent";
import { connectDB } from "@/lib/db";
import { getDailyQuotaUsage } from "@/lib/rate-limit";
import { getSystemConfig } from "@/lib/system-config";
import { getTryOnCapabilities } from "@/lib/tryon-provider";

export async function GET(req: Request) {
  try {
    const authUser = await getCurrentUser();
    if (!authUser) {
      return NextResponse.json({ error: "Please log in.", code: "UNAUTHORIZED" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const sessionId = searchParams.get("sessionId");

    await connectDB();

    const sysConfig = await getSystemConfig();

    const [capabilities, quota, consentDoc] = await Promise.all([
      Promise.resolve(getTryOnCapabilities()),
      getDailyQuotaUsage(authUser.id, "tryon", sysConfig.tryOnDailyQuota),
      sessionId && mongoose.Types.ObjectId.isValid(sessionId)
        ? getActiveSessionConsent(authUser.id, sessionId)
        : Promise.resolve(null),
    ]);

    return NextResponse.json({
      ...capabilities,
      externalEnabled: capabilities.externalEnabled && sysConfig.enableFluxTryOn,
      providerConfigured: capabilities.providerConfigured && sysConfig.enableFluxTryOn,
      dailyLimit: quota.limit,
      dailyUsed: quota.used,
      remainingToday: quota.remaining,
      hasExternalConsentForSession: hasActiveExternalTryOnConsent(consentDoc),
      hasStorageConsentForSession: hasActiveStorageConsent(consentDoc),
    });
  } catch (err) {
    console.error("GET /api/tryon/capabilities error:", err);
    return NextResponse.json(
      { error: "Unable to read try-on capabilities.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
