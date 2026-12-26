import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { buildAdminAuditFilter } from "@/lib/admin-audit";
import { connectDB } from "@/lib/db";
import { AdminAuditLog } from "@/models/AdminAuditLog";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const gate = await requireAdmin();
  if (gate.error) return gate.error;

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const page = Math.max(1, Number(searchParams.get("page")) || 1);
    const limit = Math.min(100, Math.max(10, Number(searchParams.get("limit")) || 30));
    const filter = buildAdminAuditFilter(searchParams);

    const [total, logs] = await Promise.all([
      AdminAuditLog.countDocuments(filter),
      AdminAuditLog.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
    ]);

    return NextResponse.json({
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      logs: logs.map((l) => ({
        id: l._id.toString(),
        actorEmail: l.actorEmail,
        action: l.action,
        targetType: l.targetType,
        targetId: l.targetId,
        summary: l.summary,
        changesSummary: l.changesSummary ?? null,
        createdAt: l.createdAt,
      })),
    });
  } catch (err) {
    console.error("GET /api/admin/audit error:", err);
    return NextResponse.json(
      { error: "Unable to load admin audit log.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
