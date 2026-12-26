import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireAdmin } from "@/lib/admin-auth";
import { recordAdminAudit } from "@/lib/admin-audit";
import { connectDB } from "@/lib/db";
import { AdminSalonPatchSchema } from "@/lib/salons-seed";
import { SalonPartner } from "@/models/SalonPartner";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const gate = await requireAdmin();
  if (gate.error || !gate.user) return gate.error!;

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid salon ID." }, { status: 400 });
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = AdminSalonPatchSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update payload." },
      { status: 400 }
    );
  }

  try {
    await connectDB();
    const before = await SalonPartner.findById(id).lean();
    if (!before) {
      return NextResponse.json({ error: "Salon not found." }, { status: 404 });
    }

    const updateSet: Record<string, unknown> = { ...parsed.data };
    if (parsed.data.status === "approved" && !before.lastVerifiedAt) {
      updateSet.lastVerifiedAt = new Date();
    }

    const updated = await SalonPartner.findByIdAndUpdate(
      id,
      { $set: updateSet },
      { new: true, runValidators: true }
    ).lean();

    if (!updated) {
      return NextResponse.json({ error: "Salon not found." }, { status: 404 });
    }

    const diffParts: string[] = [];
    if (parsed.data.status && parsed.data.status !== before.status) {
      diffParts.push(`status: ${before.status} -> ${parsed.data.status}`);
    }
    if (typeof parsed.data.isVerified === "boolean" && parsed.data.isVerified !== before.isVerified) {
      diffParts.push(`verified: ${before.isVerified} -> ${parsed.data.isVerified}`);
    }
    if (typeof parsed.data.isFeatured === "boolean" && parsed.data.isFeatured !== before.isFeatured) {
      diffParts.push(`featured: ${before.isFeatured} -> ${parsed.data.isFeatured}`);
    }
    if (parsed.data.name && parsed.data.name !== before.name) {
      diffParts.push(`name updated`);
    }
    if (parsed.data.bookingUrl && parsed.data.bookingUrl !== before.bookingUrl) {
      diffParts.push(`bookingUrl updated`);
    }

    await recordAdminAudit({
      actorId: gate.user.id,
      actorEmail: gate.user.email,
      action:
        parsed.data.status === "approved" && before.status === "pending"
          ? "approve_salon_partner"
          : parsed.data.status === "archived"
          ? "archive_salon_partner"
          : "update_salon_partner",
      targetType: "salon",
      targetId: id,
      summary: `Updated salon "${updated.name}" (${updated.city})`,
      changesSummary: diffParts.join("; ") || "metadata updated",
    });

    return NextResponse.json({
      salon: {
        id: updated._id.toString(),
        slug: updated.slug,
        name: updated.name,
        city: updated.city,
        status: updated.status,
        isVerified: updated.isVerified,
        isFeatured: updated.isFeatured,
        outboundClicks: updated.outboundClicks,
      },
    });
  } catch (error) {
    console.error("PATCH /api/admin/salons/[id] failed:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "Failed to update salon." }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const gate = await requireAdmin();
  if (gate.error || !gate.user) return gate.error!;

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid salon ID." }, { status: 400 });
  }

  try {
    await connectDB();
    const deleted = await SalonPartner.findByIdAndDelete(id).lean();
    if (!deleted) {
      return NextResponse.json({ error: "Salon not found." }, { status: 404 });
    }

    await recordAdminAudit({
      actorId: gate.user.id,
      actorEmail: gate.user.email,
      action: "delete_salon_partner",
      targetType: "salon",
      targetId: id,
      summary: `Permanently deleted salon "${deleted.name}" (${deleted.city})`,
      changesSummary: `previous status=${deleted.status}`,
    });

    return NextResponse.json({ ok: true, id });
  } catch (error) {
    console.error("DELETE /api/admin/salons/[id] failed:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "Failed to delete salon." }, { status: 500 });
  }
}
