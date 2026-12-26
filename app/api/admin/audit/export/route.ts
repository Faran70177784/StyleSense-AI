import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { buildAdminAuditFilter } from "@/lib/admin-audit";
import { connectDB } from "@/lib/db";
import { AdminAuditLog } from "@/models/AdminAuditLog";

export const runtime = "nodejs";

function escapeCsvCell(value: unknown): string {
  const s = String(value ?? "");
  if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export async function GET(req: Request) {
  const gate = await requireAdmin();
  if (gate.error) return gate.error;

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const format = (searchParams.get("format") || "csv").trim().toLowerCase();
    const filter = buildAdminAuditFilter(searchParams);

    const logs = await AdminAuditLog.find(filter)
      .sort({ createdAt: -1 })
      .limit(500)
      .lean();

    const mapped = logs.map((l) => ({
      id: l._id.toString(),
      createdAt: new Date(l.createdAt).toISOString(),
      actorEmail: l.actorEmail,
      action: l.action,
      targetType: l.targetType,
      targetId: l.targetId,
      summary: l.summary,
      changesSummary: l.changesSummary ?? "",
    }));

    const stamp = new Date().toISOString().slice(0, 10);

    if (format === "json") {
      return new NextResponse(JSON.stringify({ exportedAt: new Date().toISOString(), count: mapped.length, logs: mapped }, null, 2), {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition": `attachment; filename="stylesense-audit-${stamp}.json"`,
        },
      });
    }

    const header = ["id", "createdAt", "actorEmail", "action", "targetType", "targetId", "summary", "changesSummary"];
    const rows = [
      header.join(","),
      ...mapped.map((row) =>
        [
          row.id,
          row.createdAt,
          row.actorEmail,
          row.action,
          row.targetType,
          row.targetId,
          row.summary,
          row.changesSummary,
        ]
          .map(escapeCsvCell)
          .join(",")
      ),
    ];

    return new NextResponse(rows.join("\n"), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="stylesense-audit-${stamp}.csv"`,
      },
    });
  } catch (err) {
    console.error("GET /api/admin/audit/export error:", err);
    return NextResponse.json(
      { error: "Unable to export audit log.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
