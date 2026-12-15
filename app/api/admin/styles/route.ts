import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { AdminStyleSchema } from "@/lib/validators";
import { Style } from "@/models/Style";

async function requireAdmin() {
  const authUser = await getCurrentUser();
  if (!authUser) {
    return {
      error: NextResponse.json({ error: "Authentication required.", code: "UNAUTHORIZED" }, { status: 401 }),
    };
  }
  if (authUser.role !== "admin") {
    return {
      error: NextResponse.json({ error: "Administrator access required.", code: "FORBIDDEN" }, { status: 403 }),
    };
  }
  return { user: authUser };
}

export async function GET() {
  const gate = await requireAdmin();
  if (gate.error) return gate.error;

  try {
    await connectDB();
    const styles = await Style.find({}).sort({ category: 1, name: 1 }).lean();
    return NextResponse.json({ styles });
  } catch (err) {
    console.error("GET /api/admin/styles error:", err);
    return NextResponse.json({ error: "Unable to load catalogue styles.", code: "INTERNAL_ERROR" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const gate = await requireAdmin();
  if (gate.error) return gate.error;

  try {
    const body = await req.json();
    const parsed = AdminStyleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid style definition.", code: "VALIDATION_ERROR" },
        { status: 400 }
      );
    }

    await connectDB();
    const style = await Style.findOneAndUpdate(
      { slug: parsed.data.slug },
      { $set: parsed.data },
      { upsert: true, new: true }
    );
    return NextResponse.json({ style }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/styles error:", err);
    return NextResponse.json({ error: "Unable to save style.", code: "INTERNAL_ERROR" }, { status: 500 });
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
    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error("DELETE /api/admin/styles error:", err);
    return NextResponse.json({ error: "Unable to delete style.", code: "INTERNAL_ERROR" }, { status: 500 });
  }
}
