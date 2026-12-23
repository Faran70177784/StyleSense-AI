import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireAdmin } from "@/lib/admin-auth";
import { recordAdminAudit } from "@/lib/admin-audit";
import { connectDB } from "@/lib/db";
import { BarberCard } from "@/models/BarberCard";

export const runtime = "nodejs";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const gate = await requireAdmin();
  if (gate.error) return gate.error;

  const { id } = await context.params;
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid barber card id.", code: "VALIDATION_ERROR" }, { status: 400 });
  }

  try {
    await connectDB();
    const card = await BarberCard.findByIdAndUpdate(
      id,
      {
        $set: { isPublicShared: false },
        $unset: { shareToken: 1, sharedAt: 1 },
      },
      { new: true }
    )
      .select("_id title hairstyleName isPublicShared")
      .lean();

    if (!card) {
      return NextResponse.json({ error: "Barber card not found.", code: "NOT_FOUND" }, { status: 404 });
    }

    await recordAdminAudit({
      actorId: gate.user!.id,
      actorEmail: gate.user!.email,
      action: "revoke_public_qr_card",
      targetType: "barber_card",
      targetId: id,
      summary: `Revoked public QR share link for Barber Card "${card.title || card.hairstyleName}"`,
    });

    return NextResponse.json({
      revoked: true,
      cardId: card._id.toString(),
      isPublicShared: false,
    });
  } catch (err) {
    console.error("POST /api/admin/barber-cards/[id]/revoke error:", err);
    return NextResponse.json(
      { error: "Unable to revoke shared Barber Card.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
