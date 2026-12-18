import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { AnalysisSession } from "@/models/AnalysisSession";
import { Feedback } from "@/models/Feedback";
import { SessionFeedbackSchema } from "@/lib/validators";

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await getCurrentUser();
    if (!authUser) {
      return NextResponse.json({ error: "Please log in.", code: "UNAUTHORIZED" }, { status: 401 });
    }

    const { id: sessionId } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(sessionId)) {
      return NextResponse.json({ error: "Invalid sessionId.", code: "VALIDATION_ERROR" }, { status: 400 });
    }

    const { searchParams } = new URL(req.url);
    const targetType = searchParams.get("targetType") || "recommendation";
    if (!["face_analysis", "hair_analysis", "recommendation", "tryon"].includes(targetType)) {
      return NextResponse.json({ error: "Invalid targetType.", code: "VALIDATION_ERROR" }, { status: 400 });
    }

    await connectDB();

    const sessionDoc = await AnalysisSession.findOne({
      _id: sessionId,
      userId: authUser.id,
    }).lean();
    if (!sessionDoc) {
      return NextResponse.json({ error: "Analysis session not found.", code: "NOT_FOUND" }, { status: 404 });
    }

    const existing = await Feedback.findOne({
      userId: authUser.id,
      sessionId,
      targetType,
    }).lean();

    return NextResponse.json({
      feedback: existing
        ? {
            id: existing._id.toString(),
            sessionId: existing.sessionId.toString(),
            targetType: existing.targetType,
            wasAccurate: existing.wasAccurate,
            comment: existing.comment ?? "",
            createdAt: existing.createdAt,
          }
        : null,
    });
  } catch (err) {
    console.error("GET /api/analysis/[id]/feedback error:", err);
    return NextResponse.json(
      { error: "Unable to load session feedback.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await getCurrentUser();
    if (!authUser) {
      return NextResponse.json({ error: "Please log in.", code: "UNAUTHORIZED" }, { status: 401 });
    }

    const { id: sessionId } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(sessionId)) {
      return NextResponse.json({ error: "Invalid sessionId.", code: "VALIDATION_ERROR" }, { status: 400 });
    }

    const body = await req.json().catch(() => null);
    const parsed = SessionFeedbackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid feedback payload.", code: "VALIDATION_ERROR" },
        { status: 400 }
      );
    }

    await connectDB();

    const sessionDoc = await AnalysisSession.findOne({
      _id: sessionId,
      userId: authUser.id,
    }).lean();
    if (!sessionDoc) {
      return NextResponse.json({ error: "Analysis session not found.", code: "NOT_FOUND" }, { status: 404 });
    }

    const fb = await Feedback.findOneAndUpdate(
      {
        userId: authUser.id,
        sessionId,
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
      {
        feedbackId: fb._id.toString(),
        recorded: true,
        feedback: {
          id: fb._id.toString(),
          sessionId: fb.sessionId.toString(),
          targetType: fb.targetType,
          wasAccurate: fb.wasAccurate,
          comment: fb.comment ?? "",
          createdAt: fb.createdAt,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/analysis/[id]/feedback error:", err);
    return NextResponse.json(
      { error: "Unable to record feedback.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
