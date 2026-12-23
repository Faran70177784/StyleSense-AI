import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";
import { recordAdminAudit } from "@/lib/admin-audit";
import { connectDB } from "@/lib/db";
import { AdminStyleSchema } from "@/lib/validators";
import { Style } from "@/models/Style";

export const runtime = "nodejs";

const AdminStylePatchSchema = z
  .object({
    id: z.string().min(1),
    isActive: z.boolean().optional(),
    name: z.string().trim().min(2).max(100).optional(),
    description: z.string().trim().min(10).max(600).optional(),
    maintenanceLevel: z.enum(["low", "medium", "high"]).optional(),
    barberSpec: z
      .object({
        topStyle: z.string().trim().min(2).max(200),
        topLength: z.string().trim().min(1).max(120),
        sideStyle: z.string().trim().min(2).max(200),
        fadeType: z.string().trim().min(1).max(120),
        backStyle: z.string().trim().min(2).max(200),
        beardDetails: z.string().trim().max(300).optional(),
        stylingInstructions: z.string().trim().min(5).max(800),
      })
      .optional(),
  })
  .strict();

export async function GET() {
  const gate = await requireAdmin();
  if (gate.error) return gate.error;

  try {
    await connectDB();
    const styles = await Style.find({}).sort({ category: 1, name: 1 }).lean();
    return NextResponse.json({ styles });
  } catch (err) {
    console.error("GET /api/admin/styles error:", err);
    return NextResponse.json(
      { error: "Unable to load catalogue styles.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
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

  const parsed = AdminStyleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid style definition.", code: "VALIDATION_ERROR" },
      { status: 400 }
    );
  }

  try {
    await connectDB();
    const style = await Style.findOneAndUpdate(
      { slug: parsed.data.slug },
      { $set: { ...parsed.data, isActive: true } },
      { upsert: true, new: true }
    );

    await recordAdminAudit({
      actorId: gate.user!.id,
      actorEmail: gate.user!.email,
      action: "upsert_style",
      targetType: "style",
      targetId: style._id.toString(),
      summary: `Saved style "${style.name}" (${style.slug})`,
    });

    return NextResponse.json({ style }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/styles error:", err);
    return NextResponse.json({ error: "Unable to save style.", code: "INTERNAL_ERROR" }, { status: 500 });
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

  const parsed = AdminStylePatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid style update.", code: "VALIDATION_ERROR" },
      { status: 400 }
    );
  }

  const { id, ...updates } = parsed.data;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid style id.", code: "VALIDATION_ERROR" }, { status: 400 });
  }

  try {
    await connectDB();
    const style = await Style.findByIdAndUpdate(id, { $set: updates }, { new: true }).lean();
    if (!style) {
      return NextResponse.json({ error: "Style not found.", code: "NOT_FOUND" }, { status: 404 });
    }

    await recordAdminAudit({
      actorId: gate.user!.id,
      actorEmail: gate.user!.email,
      action: "update_style",
      targetType: "style",
      targetId: id,
      summary: `Updated style "${style.name}" (${Object.keys(updates).join(", ")})`,
    });

    return NextResponse.json({ style });
  } catch (err) {
    console.error("PATCH /api/admin/styles error:", err);
    return NextResponse.json({ error: "Unable to update style.", code: "INTERNAL_ERROR" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const gate = await requireAdmin();
  if (gate.error) return gate.error;

  try {
    const url = new URL(req.url);
    const id = url.searchParams.get("id");
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Valid style id is required.", code: "VALIDATION_ERROR" }, { status: 400 });
    }
    await connectDB();
    const deleted = await Style.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ error: "Style not found.", code: "NOT_FOUND" }, { status: 404 });
    }

    await recordAdminAudit({
      actorId: gate.user!.id,
      actorEmail: gate.user!.email,
      action: "delete_style",
      targetType: "style",
      targetId: id,
      summary: `Deleted style "${deleted.name}" (${deleted.slug})`,
    });

    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error("DELETE /api/admin/styles error:", err);
    return NextResponse.json({ error: "Unable to delete style.", code: "INTERNAL_ERROR" }, { status: 500 });
  }
}
