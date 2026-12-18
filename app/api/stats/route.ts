import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { computeTrimMetrics } from "@/lib/routine-service";
import { todayDateKey } from "@/lib/utils";
import { AnalysisSession } from "@/models/AnalysisSession";
import { BarberCard } from "@/models/BarberCard";
import { Feedback } from "@/models/Feedback";
import { RoutineLog } from "@/models/RoutineLog";
import { SavedStyle } from "@/models/SavedStyle";
import { TryOnJob } from "@/models/TryOnJob";

export async function GET() {
  try {
    const authUser = await getCurrentUser();
    if (!authUser) {
      return NextResponse.json({ error: "Please log in.", code: "UNAUTHORIZED" }, { status: 401 });
    }

    await connectDB();

    const [
      sessions,
      savedCount,
      barberCardsCount,
      tryOnCount,
      feedbackDocs,
      routineDoc,
    ] = await Promise.all([
      AnalysisSession.find({ userId: authUser.id })
        .sort({ createdAt: -1 })
        .limit(100)
        .select("confirmedFaceShape status createdAt topStyleName")
        .lean(),
      SavedStyle.countDocuments({ userId: authUser.id }),
      BarberCard.countDocuments({ userId: authUser.id }),
      TryOnJob.countDocuments({ userId: authUser.id }),
      Feedback.find({ userId: authUser.id })
        .select("wasAccurate targetType createdAt")
        .lean(),
      RoutineLog.findOne({ userId: authUser.id }).lean(),
    ]);

    const shapeCounts: Record<string, number> = {};
    const statusCounts: Record<string, number> = {};
    const dayMap = new Map<string, number>();

    // Prepare last 7 calendar days (UTC) for zero-padded trend series
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - i));
      dayMap.set(d.toISOString().slice(0, 10), 0);
    }

    for (const s of sessions) {
      if (s.confirmedFaceShape) {
        shapeCounts[s.confirmedFaceShape] = (shapeCounts[s.confirmedFaceShape] ?? 0) + 1;
      }
      statusCounts[s.status] = (statusCounts[s.status] ?? 0) + 1;
      const dayKey = new Date(s.createdAt).toISOString().slice(0, 10);
      if (dayMap.has(dayKey)) {
        dayMap.set(dayKey, (dayMap.get(dayKey) ?? 0) + 1);
      }
    }

    const totalFeedback = feedbackDocs.length;
    const accurateCount = feedbackDocs.filter((f) => f.wasAccurate).length;
    const accuracyRatePct =
      totalFeedback > 0 ? Math.round((accurateCount / totalFeedback) * 100) : null;

    const activitySeries = Array.from(dayMap.entries()).map(([date, count]) => ({
      date,
      label: date.slice(5),
      count,
    }));

    const faceShapeBreakdown = Object.entries(shapeCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([shape, count]) => ({ shape, count }));

    const currentDateKey = todayDateKey();
    const routineSteps = routineDoc?.steps ?? [];
    const stepsCompletedToday =
      routineDoc?.lastCheckInDateKey === currentDateKey
        ? routineSteps.filter((s) => s.completedToday).length
        : 0;
    const trimMetrics = computeTrimMetrics(
      routineDoc?.lastHaircutDate,
      routineDoc?.trimIntervalWeeks
    );

    return NextResponse.json({
      totals: {
        analyses: sessions.length,
        savedStyles: savedCount,
        barberCards: barberCardsCount,
        tryOns: tryOnCount,
      },
      activitySeries,
      faceShapeBreakdown,
      statusBreakdown: Object.entries(statusCounts).map(([status, count]) => ({ status, count })),
      feedbackAccuracy: {
        total: totalFeedback,
        accurate: accurateCount,
        needsAdjustment: totalFeedback - accurateCount,
        accuracyRatePct,
      },
      routineSummary: {
        stepsCompletedToday,
        totalSteps: routineSteps.length,
        trim: trimMetrics,
      },
    });
  } catch (err) {
    console.error("GET /api/stats error:", err);
    return NextResponse.json(
      { error: "Unable to load analytics statistics.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
