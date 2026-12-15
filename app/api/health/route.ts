import { NextResponse } from "next/server";
import { connectDB, isDatabaseConfigured } from "@/lib/db";
import { isCloudinaryConfigured } from "@/lib/cloudinary";
import { isGeminiConfigured } from "@/lib/ai";
import { evaluateHealthReadiness } from "@/lib/health";
import { getActiveTryOnProvider } from "@/lib/tryon-provider";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/health
 * - `?probe=live`: Liveness probe (always 200 if Node.js process is responding; no DB required).
 * - Default: Readiness probe (200 if AUTH_SECRET + MongoDB connected; 503 otherwise).
 * Never exposes credentials, connection strings, or internal stack traces.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  if (url.searchParams.get("probe") === "live") {
    return NextResponse.json(
      {
        status: "alive",
        probe: "liveness",
        timestamp: new Date().toISOString(),
      },
      { status: 200 }
    );
  }

  const dbConfigured = isDatabaseConfigured();
  let dbConnected = false;

  if (dbConfigured) {
    try {
      await connectDB();
      dbConnected = true;
    } catch {
      dbConnected = false;
    }
  }

  const services = {
    authSecret: Boolean(process.env.AUTH_SECRET?.trim()),
    databaseConfigured: dbConfigured,
    databaseConnected: dbConnected,
    cloudinaryConfigured: isCloudinaryConfigured(),
    geminiConfigured: isGeminiConfigured(),
    tryOnProviderConfigured: getActiveTryOnProvider().isConfigured(),
    cronConfigured: Boolean(process.env.CRON_SECRET?.trim()),
  };

  const readiness = evaluateHealthReadiness(services);

  return NextResponse.json(
    {
      status: readiness.status,
      probe: "readiness",
      timestamp: new Date().toISOString(),
      required: {
        authSecret: services.authSecret,
        databaseConfigured: services.databaseConfigured,
        databaseConnected: services.databaseConnected,
      },
      optional: {
        cloudinaryConfigured: services.cloudinaryConfigured,
        geminiConfigured: services.geminiConfigured,
        tryOnProviderConfigured: services.tryOnProviderConfigured,
        cronConfigured: services.cronConfigured,
      },
    },
    { status: readiness.httpStatus }
  );
}
