import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { checkPersistentRateLimit } from "@/lib/rate-limit";
import { SalonApplySchema, slugifySalonName } from "@/lib/salons-seed";
import { SalonPartner } from "@/models/SalonPartner";

function extractClientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim().slice(0, 64);
  return (req.headers.get("x-real-ip") || "unknown").slice(0, 64);
}

export async function POST(req: NextRequest) {
  try {
    const ip = extractClientIp(req);
    const rl = await checkPersistentRateLimit(`salon:apply:${ip}`, 5, 60 * 60_000, {
      failClosed: true,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Submission rate limit reached. Please try again later." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
    }

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

    const parsed = SalonApplySchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Invalid salon application details.",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    await connectDB();
    const baseSlug = slugifySalonName(parsed.data.name, parsed.data.city);
    const existing = await SalonPartner.findOne({ slug: baseSlug }).select("_id").lean();
    const slug = existing ? `${baseSlug}-${Date.now().toString(36).slice(-4)}` : baseSlug;

    const created = await SalonPartner.create({
      ...parsed.data,
      slug,
      websiteUrl: parsed.data.websiteUrl ?? parsed.data.bookingUrl,
      googleMapsUrl:
        parsed.data.googleMapsUrl ??
        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${parsed.data.name} ${parsed.data.area} ${parsed.data.city}`
        )}`,
      status: "pending",
      isVerified: false,
      isFeatured: false,
      outboundClicks: 0,
    });

    return NextResponse.json(
      {
        ok: true,
        id: created._id.toString(),
        slug: created.slug,
        status: created.status,
        message:
          "Thank you! Your salon listing has been submitted for Admin verification before going live.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/salons/apply failed:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json(
      { error: "Unable to submit salon application right now." },
      { status: 500 }
    );
  }
}
