import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { verifyCronBearerToken } from "@/lib/cron-auth";
import { processPendingDeletions } from "@/lib/deletion-queue";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const MAX_BATCH_PER_INVOCATION = 25;

async function runWorkerBatch() {
  await connectDB();
  const report = await processPendingDeletions({ batchSize: MAX_BATCH_PER_INVOCATION });
  return NextResponse.json(
    {
      ok: true,
      timestamp: new Date().toISOString(),
      report: {
        claimed: report.claimed,
        completed: report.completed,
        rescheduled: report.rescheduled,
        permanentlyFailed: report.permanentlyFailed,
      },
    },
    { status: 200 }
  );
}

/**
 * GET /api/internal/process-deletions
 * Vercel Cron entrypoint (Vercel Cron invokes GET with `Authorization: Bearer <CRON_SECRET>`).
 * Strictly requires a valid CRON_SECRET bearer token. Never exposes secrets, user info, or image URLs.
 */
export async function GET(req: Request) {
  try {
    const authCheck = verifyCronBearerToken(
      req.headers.get("authorization"),
      process.env.CRON_SECRET
    );
    if (!authCheck.ok) {
      return NextResponse.json(
        {
          error:
            authCheck.code === "CRON_NOT_CONFIGURED"
              ? "Cron worker secret is not configured on the server."
              : "Invalid or missing cron authorization token.",
          code: authCheck.code,
        },
        { status: authCheck.status }
      );
    }

    return await runWorkerBatch();
  } catch (err) {
    console.error("GET /api/internal/process-deletions error:", err);
    return NextResponse.json(
      { error: "Deletion retry worker failed.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/internal/process-deletions
 * Manual/external scheduler entrypoint.
 * Authorized by either `Authorization: Bearer <CRON_SECRET>` OR an authenticated server-side `admin` session.
 */
export async function POST(req: Request) {
  try {
    const cronCheck = verifyCronBearerToken(
      req.headers.get("authorization"),
      process.env.CRON_SECRET
    );

    if (!cronCheck.ok) {
      const user = await getCurrentUser();
      if (!user) {
        return NextResponse.json(
          { error: "Cron token or administrator authentication required.", code: "UNAUTHORIZED" },
          { status: 401 }
        );
      }
      if (user.role !== "admin") {
        return NextResponse.json(
          { error: "Administrator access required.", code: "FORBIDDEN" },
          { status: 403 }
        );
      }
    }

    return await runWorkerBatch();
  } catch (err) {
    console.error("POST /api/internal/process-deletions error:", err);
    return NextResponse.json(
      { error: "Deletion retry worker failed.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
