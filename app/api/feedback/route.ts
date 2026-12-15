import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { AnalysisSession } from "@/models/AnalysisSession";
import { Feedback } from "@/models/Feedback";
import { FeedbackSchema } from "@/lib/validators";

export async function GET() {
  try {
    const authUser = await getCurrentUser();
    if (!authUser) {
      return NextResponse.json({ error: "Please log in.", code: "UNAUTHORIZED" }, { status: 401 });
    }

    await connectDB();
    const list = await Feedback.find({ userId: authUser.id }).sort({ createdAt: -1 }).limit(50).lean();

    return NextResponse.json({
      feedback: list.map((f) => ({
        id: f._id.toString(),
        sessionId: f.sessionId.toString(),
        targetType: f.targetType,
        wasAccurate: f.wasAccurate,
        comment: f.comment ?? "",
        createdAt: f.createdAt,
      })),
    });
  } catch (err) {
    console.error("GET /api/feedback error:", err);
    return NextResponse.json(
      { error: "Unable to load feedback.", code: "INTERNAL_ERROR" },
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
    const parsed = FeedbackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid feedback payload.", code: "VALIDATION_ERROR" },
        { status: 400 }
      );
    }

    if (!mongoose.Types.ObjectId.isValid(parsed.data.sessionId)) {
      return NextResponse.json({ error: "Invalid sessionId.", code: "VALIDATION_ERROR" }, { status: 400 });
    }

    await connectDB();

    // Verify the session belongs to this authenticated user
    const sessionDoc = await AnalysisSession.findOne({
      _id: parsed.data.sessionId,
      userId: authUser.id,
    }).lean();
    if (!sessionDoc) {
      return NextResponse.json({ error: "Analysis session not found.", code: "NOT_FOUND" }, { status: 404 });
    }

    const fb = await Feedback.findOneAndUpdate(
      {
        userId: authUser.id,
        sessionId: parsed.data.sessionId,
        targetType: parsed.data.targetType,
      },
      {
        $set: {
          wasAccurate: parsed.data.wasAccurate,
          comment: parsed.data.comment ?? "",
        },
      },
      { upsert: true, new: true }
    );

    return NextResponse.json(
      { feedbackId: fb._id.toString(), recorded: true },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/feedback error:", err);
    return NextResponse.json(
      { error: "Unable to record feedback.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
