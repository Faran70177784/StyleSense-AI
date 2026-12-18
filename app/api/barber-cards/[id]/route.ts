import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { BarberCardUpdateSchema } from "@/lib/validators";
import { BarberCard } from "@/models/BarberCard";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await getCurrentUser();
    if (!authUser) {
      return NextResponse.json({ error: "Please log in.", code: "UNAUTHORIZED" }, { status: 401 });
    }

    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Valid card id is required.", code: "VALIDATION_ERROR" }, { status: 400 });
    }

    const body = await req.json().catch(() => null);
    const parsed = BarberCardUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid Barber Card update.", code: "VALIDATION_ERROR" },
        { status: 400 }
      );
    }

    await connectDB();

    const updated = await BarberCard.findOneAndUpdate(
      { _id: id, userId: authUser.id },
      { $set: parsed.data },
      { new: true }
    ).lean();

    if (!updated) {
      return NextResponse.json({ error: "Barber card not found.", code: "NOT_FOUND" }, { status: 404 });
    }

    return NextResponse.json({ card: updated });
  } catch (err) {
    console.error("PATCH /api/barber-cards/[id] error:", err);
    return NextResponse.json(
      { error: "Unable to update barber reference card.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await getCurrentUser();
    if (!authUser) {
      return NextResponse.json({ error: "Please log in.", code: "UNAUTHORIZED" }, { status: 401 });
    }

    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Valid card id is required.", code: "VALIDATION_ERROR" }, { status: 400 });
    }

    await connectDB();
    const deleted = await BarberCard.findOneAndDelete({ _id: id, userId: authUser.id });
    if (!deleted) {
      return NextResponse.json({ error: "Barber card not found.", code: "NOT_FOUND" }, { status: 404 });
    }

    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error("DELETE /api/barber-cards/[id] error:", err);
    return NextResponse.json(
      { error: "Unable to delete barber reference card.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
