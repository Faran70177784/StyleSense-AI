import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { recordAdminAudit } from "@/lib/admin-audit";
import { connectDB } from "@/lib/db";
import { checkSalonUrlReachability } from "@/lib/salons-seed";
import { SalonPartner } from "@/models/SalonPartner";

export async function POST() {
  const gate = await requireAdmin();
  if (gate.error || !gate.user) return gate.error!;

  try {
    await connectDB();
    const salons = await SalonPartner.find({ status: "approved" })
      .select("_id slug name bookingUrl")
      .lean();

    const results = await Promise.all(
      salons.map((s) =>
        checkSalonUrlReachability(
          {
            id: s._id.toString(),
            slug: s.slug,
            name: s.name,
            bookingUrl: s.bookingUrl,
          },
          7000
        )
      )
    );

    const now = new Date();
    const okIds = results.filter((r) => r.ok).map((r) => r.id);
    if (okIds.length > 0) {
      await SalonPartner.updateMany(
        { _id: { $in: okIds } },
        { $set: { lastVerifiedAt: now } }
      );
    }

    const healthyCount = okIds.length;
    const failedCount = results.length - healthyCount;

    await recordAdminAudit({
      actorId: gate.user.id,
      actorEmail: gate.user.email,
      action: "verify_salon_links",
      targetType: "salon",
      targetId: "all_approved",
      summary: `Verified ${results.length} Pakistan salon booking URLs (${healthyCount} healthy, ${failedCount} failed)`,
      changesSummary: `healthy=${healthyCount}, failed=${failedCount}`,
    });

    return NextResponse.json({
      checkedAt: now.toISOString(),
      total: results.length,
      healthyCount,
      failedCount,
      results,
    });
  } catch (error) {
    console.error(
      "POST /api/admin/salons/verify-links failed:",
      error instanceof Error ? error.message : "unknown"
    );
    return NextResponse.json({ error: "Failed to verify salon URLs." }, { status: 500 });
  }
}
