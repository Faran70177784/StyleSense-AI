import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { SavedStyle } from "@/models/SavedStyle";
import { Style } from "@/models/Style";
import { SaveStyleSchema } from "@/lib/validators";

export async function GET() {
  try {
    const authUser = await getCurrentUser();
    if (!authUser) {
      return NextResponse.json({ error: "Please log in.", code: "UNAUTHORIZED" }, { status: 401 });
    }

    await connectDB();

    const saved = await SavedStyle.find({ userId: authUser.id })
      .populate("styleId")
      .sort({ createdAt: -1 })
      .lean();

    const items = saved
      .filter((item) => item.styleId)
      .map((item) => {
        const style = item.styleId as unknown as Record<string, unknown> & {
          _id: mongoose.Types.ObjectId;
        };
        return {
          id: item._id.toString(),
          notes: item.notes ?? "",
          createdAt: item.createdAt,
          sessionId: item.sessionId?.toString() ?? null,
          style: {
            ...style,
            _id: style._id.toString(),
          },
        };
      });

    return NextResponse.json({ savedStyles: items });
  } catch (err) {
    console.error("GET /api/saved error:", err);
    return NextResponse.json(
      { error: "Unable to load saved styles.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const authUser = await getCurrentUser();
    if (!authUser) {
      return NextResponse.json({ error: "Please log in.", code: "UNAUTHORIZED" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = SaveStyleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid request.", code: "VALIDATION_ERROR" },
        { status: 400 }
      );
    }

    await connectDB();

    // Accept either MongoDB ObjectId or style slug
    let styleDoc = null;
    if (mongoose.Types.ObjectId.isValid(parsed.data.styleId)) {
      styleDoc = await Style.findById(parsed.data.styleId).lean();
    } else {
      styleDoc = await Style.findOne({ slug: parsed.data.styleId }).lean();
    }

    if (!styleDoc) {
      return NextResponse.json({ error: "Style not found.", code: "NOT_FOUND" }, { status: 404 });
    }

    const saved = await SavedStyle.findOneAndUpdate(
      { userId: authUser.id, styleId: styleDoc._id },
      {
        $set: {
          notes: parsed.data.notes ?? "",
          ...(parsed.data.sessionId && mongoose.Types.ObjectId.isValid(parsed.data.sessionId)
            ? { sessionId: parsed.data.sessionId }
            : {}),
        },
      },
      { upsert: true, new: true }
    );

    return NextResponse.json(
      {
        savedId: saved._id.toString(),
        styleId: styleDoc._id.toString(),
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/saved error:", err);
    return NextResponse.json(
      { error: "Unable to save style.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const authUser = await getCurrentUser();
    if (!authUser) {
      return NextResponse.json({ error: "Please log in.", code: "UNAUTHORIZED" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    const styleId = searchParams.get("styleId");

    await connectDB();

    if (id && mongoose.Types.ObjectId.isValid(id)) {
      const removed = await SavedStyle.findOneAndDelete({ _id: id, userId: authUser.id });
      if (!removed) {
        return NextResponse.json({ error: "Saved style not found.", code: "NOT_FOUND" }, { status: 404 });
      }
      return NextResponse.json({ deleted: true });
    }

    if (styleId && mongoose.Types.ObjectId.isValid(styleId)) {
      const removed = await SavedStyle.findOneAndDelete({ styleId, userId: authUser.id });
      if (!removed) {
        return NextResponse.json({ error: "Saved style not found.", code: "NOT_FOUND" }, { status: 404 });
      }
      return NextResponse.json({ deleted: true });
    }

    return NextResponse.json(
      { error: "Provide a valid id or styleId query parameter.", code: "VALIDATION_ERROR" },
      { status: 400 }
    );
  } catch (err) {
    console.error("DELETE /api/saved error:", err);
    return NextResponse.json(
      { error: "Unable to remove saved style.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
