import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { checkPersistentRateLimit } from "@/lib/rate-limit";
import { SalonPartner } from "@/models/SalonPartner";

function extractClientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim().slice(0, 64);
  return (req.headers.get("x-real-ip") || "unknown").slice(0, 64);
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid salon identifier." }, { status: 400 });
    }

    const ip = extractClientIp(req);
    const rl = await checkPersistentRateLimit(`salon:click:${ip}`, 60, 60_000, {
      failClosed: false,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many booking clicks. Please try again in a moment." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
    }

    await connectDB();
    const updated = await SalonPartner.findOneAndUpdate(
      { _id: new mongoose.Types.ObjectId(id), status: "approved" },
      { $inc: { outboundClicks: 1 } },
      { new: true }
    )
      .select("_id outboundClicks")
      .lean();

    if (!updated) {
      return NextResponse.json({ error: "Salon not found." }, { status: 404 });
    }

    return NextResponse.json({
      ok: true,
      salonId: updated._id.toString(),
      outboundClicks: updated.outboundClicks,
    });
  } catch (error) {
    console.error(
      "POST /api/salons/[id]/track-click failed:",
      error instanceof Error ? error.message : "unknown"
    );
    return NextResponse.json({ error: "Unable to record booking click." }, { status: 500 });
  }
}
