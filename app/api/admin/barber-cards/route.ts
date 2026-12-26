import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { connectDB } from "@/lib/db";
import { BarberCard, User } from "@/models";

export const runtime = "nodejs";

export async function GET() {
  const gate = await requireAdmin();
  if (gate.error) return gate.error;

  try {
    await connectDB();
    const cards = await BarberCard.find({
      isPublicShared: true,
      shareToken: { $exists: true, $ne: null },
    })
      .select(
        "_id userId title hairstyleName beardStyleName mustacheStyleName topStyle topLength fadeType shareToken sharedAt createdAt"
      )
      .sort({ sharedAt: -1, createdAt: -1 })
      .limit(100)
      .lean();

    const ownerIds = Array.from(new Set(cards.map((c) => c.userId.toString())));
    const owners =
      ownerIds.length > 0
        ? await User.find({ _id: { $in: ownerIds } }).select("_id email name").lean()
        : [];
    const ownerMap = new Map(owners.map((o) => [o._id.toString(), o]));

    return NextResponse.json({
      total: cards.length,
      cards: cards.map((c) => {
        const owner = ownerMap.get(c.userId.toString());
        return {
          id: c._id.toString(),
          title: c.title || c.hairstyleName,
          hairstyleName: c.hairstyleName,
          beardStyleName: c.beardStyleName || "Clean-Shaven",
          mustacheStyleName: c.mustacheStyleName || null,
          specPreview: `${c.topStyle} · ${c.topLength} · ${c.fadeType}`,
          shareToken: c.shareToken ?? "",
          shareTokenPreview: c.shareToken ? `${c.shareToken.slice(0, 8)}...` : "",
          ownerEmail: owner?.email ?? "unknown",
          sharedAt: c.sharedAt ?? c.createdAt,
        };
      }),
    });
  } catch (err) {
    console.error("GET /api/admin/barber-cards error:", err);
    return NextResponse.json(
      { error: "Unable to load public QR moderation queue.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
