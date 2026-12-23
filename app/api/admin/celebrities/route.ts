import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";
import { recordAdminAudit } from "@/lib/admin-audit";
import { connectDB } from "@/lib/db";
import { ensureCelebritiesSeeded } from "@/lib/celebrity-service";
import { CelebrityLook } from "@/models/CelebrityLook";

export const runtime = "nodejs";

const AdminCelebrityPatchSchema = z
  .object({
    id: z.string().min(1),
    isActive: z.boolean().optional(),
    hairStyleName: z.string().trim().min(2).max(120).optional(),
    hairLengthSize: z.string().trim().min(2).max(180).optional(),
    hairSilhouette: z.string().trim().min(2).max(240).optional(),
    beardStyle: z.string().trim().min(1).max(120).optional(),
    mustacheStyle: z.string().trim().min(1).max(120).optional(),
    hairColorTone: z.string().trim().min(2).max(120).optional(),
    barberBlueprint: z
      .object({
        clipperGuards: z.string().trim().min(2).max(300),
        topScissorTechnique: z.string().trim().min(2).max(300),
        hairlineNapeDetails: z.string().trim().min(2).max(300),
        beardMustacheTrim: z.string().trim().min(2).max(300),
        stylingProducts: z.string().trim().min(2).max(300),
        readThisToBarber: z.string().trim().min(10).max(600),
      })
      .optional(),
  })
  .strict();

export async function GET() {
  const gate = await requireAdmin();
  if (gate.error) return gate.error;

  try {
    await connectDB();
    await ensureCelebritiesSeeded();
    const celebrities = await CelebrityLook.find({}).sort({ name: 1 }).lean();
    return NextResponse.json({ celebrities });
  } catch (err) {
    console.error("GET /api/admin/celebrities error:", err);
    return NextResponse.json(
      { error: "Unable to load celebrity lookbook.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  const gate = await requireAdmin();
  if (gate.error) return gate.error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body.", code: "VALIDATION_ERROR" },
      { status: 400 }
    );
  }

  const parsed = AdminCelebrityPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Invalid celebrity update payload.",
        code: "VALIDATION_ERROR",
      },
      { status: 400 }
    );
  }

  const { id, ...updates } = parsed.data;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json(
      { error: "Invalid celebrity id.", code: "VALIDATION_ERROR" },
      { status: 400 }
    );
  }

  try {
    await connectDB();
    const celebrity = await CelebrityLook.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true }
    ).lean();
    if (!celebrity) {
      return NextResponse.json({ error: "Celebrity entry not found.", code: "NOT_FOUND" }, { status: 404 });
    }

    await recordAdminAudit({
      actorId: gate.user!.id,
      actorEmail: gate.user!.email,
      action: "update_celebrity",
      targetType: "celebrity",
      targetId: id,
      summary: `Updated celebrity "${celebrity.name}" (${Object.keys(updates).join(", ")})`,
    });

    return NextResponse.json({ celebrity });
  } catch (err) {
    console.error("PATCH /api/admin/celebrities error:", err);
    return NextResponse.json(
      { error: "Unable to update celebrity entry.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
