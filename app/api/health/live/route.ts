import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/health/live
 * Lightweight liveness endpoint confirming the Next.js server process is responding.
 * Does not require MongoDB, Cloudinary, or optional AI providers.
 */
export async function GET() {
  return NextResponse.json(
    {
      status: "alive",
      probe: "liveness",
      timestamp: new Date().toISOString(),
    },
    { status: 200 }
  );
}
