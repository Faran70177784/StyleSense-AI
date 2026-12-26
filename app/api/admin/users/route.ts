import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";
import { recordAdminAudit } from "@/lib/admin-audit";
import { validateAdminUserGovernanceChange } from "@/lib/admin-users-guard";
import { connectDB } from "@/lib/db";
import { AnalysisSession, BarberCard, User } from "@/models";

export const runtime = "nodejs";

const AdminUserPatchSchema = z
  .object({
    userId: z.string().min(1),
    role: z.enum(["user", "admin"]).optional(),
    status: z.enum(["active", "suspended"]).optional(),
  })
  .strict()
  .refine((d) => Boolean(d.role || d.status), {
    message: "Provide role or status to update.",
  });

function escapeCsvCell(value: unknown): string {
  const s = String(value ?? "");
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function GET(req: Request) {
  const gate = await requireAdmin();
  if (gate.error) return gate.error;

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const page = Math.max(1, Number(searchParams.get("page")) || 1);
    const limit = Math.min(100, Math.max(5, Number(searchParams.get("limit")) || 20));
    const search = (searchParams.get("search") || "").trim();
    const roleFilter = (searchParams.get("role") || "").trim();
    const statusFilter = (searchParams.get("status") || "").trim();
    const sortBy = (searchParams.get("sort") || "newest").trim();
    const format = (searchParams.get("format") || "json").trim().toLowerCase();

    const filter: Record<string, unknown> = {};
    if (roleFilter === "user" || roleFilter === "admin") {
      filter.role = roleFilter;
    }
    if (statusFilter === "active") {
      filter.status = { $ne: "suspended" };
    } else if (statusFilter === "suspended") {
      filter.status = "suspended";
    }
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { name: { $regex: escaped, $options: "i" } },
        { email: { $regex: escaped, $options: "i" } },
      ];
    }

    const isCsv = format === "csv";
    const [total, users, publicQrCards] = await Promise.all([
      User.countDocuments(filter),
      User.find(filter)
        .select("_id name email role status createdAt")
        .sort({ createdAt: -1 })
        .skip(isCsv ? 0 : (page - 1) * limit)
        .limit(isCsv ? 500 : limit)
        .lean(),
      isCsv
        ? Promise.resolve([])
        : BarberCard.find({ isPublicShared: true, shareToken: { $exists: true, $ne: null } })
            .select("_id userId title hairstyleName shareToken sharedAt createdAt")
            .sort({ sharedAt: -1, createdAt: -1 })
            .limit(40)
            .lean(),
    ]);

    const userIds = users.map((u) => u._id);
    const [analysisCounts, cardCounts] = await Promise.all([
      userIds.length > 0
        ? AnalysisSession.aggregate<{ _id: mongoose.Types.ObjectId; count: number }>([
            { $match: { userId: { $in: userIds } } },
            { $group: { _id: "$userId", count: { $sum: 1 } } },
          ])
        : Promise.resolve([]),
      userIds.length > 0
        ? BarberCard.aggregate<{ _id: mongoose.Types.ObjectId; count: number }>([
            { $match: { userId: { $in: userIds } } },
            { $group: { _id: "$userId", count: { $sum: 1 } } },
          ])
        : Promise.resolve([]),
    ]);

    const analysisMap = new Map(analysisCounts.map((r) => [r._id.toString(), r.count]));
    const cardMap = new Map(cardCounts.map((r) => [r._id.toString(), r.count]));

    const mappedUsers = users.map((u) => ({
      id: u._id.toString(),
      name: u.name,
      email: u.email,
      role: u.role,
      status: u.status ?? "active",
      analysisCount: analysisMap.get(u._id.toString()) ?? 0,
      barberCardCount: cardMap.get(u._id.toString()) ?? 0,
      createdAt: u.createdAt,
    }));

    if (sortBy === "analyses") {
      mappedUsers.sort((a, b) => b.analysisCount - a.analysisCount);
    }

    if (isCsv) {
      const header = ["id", "name", "email", "role", "status", "analysisCount", "barberCardCount", "createdAt"];
      const rows = [
        header.join(","),
        ...mappedUsers.map((u) =>
          [
            u.id,
            u.name,
            u.email,
            u.role,
            u.status,
            u.analysisCount,
            u.barberCardCount,
            new Date(u.createdAt).toISOString(),
          ]
            .map(escapeCsvCell)
            .join(",")
        ),
      ];
      return new NextResponse(rows.join("\n"), {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="stylesense-users-${new Date().toISOString().slice(0, 10)}.csv"`,
        },
      });
    }

    const qrOwnerIds = Array.from(new Set(publicQrCards.map((c) => c.userId.toString())));
    const qrOwners =
      qrOwnerIds.length > 0
        ? await User.find({ _id: { $in: qrOwnerIds } }).select("_id email name").lean()
        : [];
    const qrOwnerMap = new Map(qrOwners.map((o) => [o._id.toString(), o]));

    return NextResponse.json({
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      users: mappedUsers,
      publicQrCards: publicQrCards.map((c) => {
        const owner = qrOwnerMap.get(c.userId.toString());
        return {
          id: c._id.toString(),
          title: c.title || c.hairstyleName,
          hairstyleName: c.hairstyleName,
          shareTokenPreview: c.shareToken ? `${c.shareToken.slice(0, 8)}...` : "",
          shareToken: c.shareToken ?? "",
          ownerEmail: owner?.email ?? "unknown",
          sharedAt: c.sharedAt ?? c.createdAt,
        };
      }),
    });
  } catch (err) {
    console.error("GET /api/admin/users error:", err);
    return NextResponse.json(
      { error: "Unable to load user directory.", code: "INTERNAL_ERROR" },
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

  const parsed = AdminUserPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid user update payload.", code: "VALIDATION_ERROR" },
      { status: 400 }
    );
  }

  const { userId, role, status } = parsed.data;
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    return NextResponse.json({ error: "Invalid userId.", code: "VALIDATION_ERROR" }, { status: 400 });
  }

  try {
    await connectDB();
    const target = await User.findById(userId).select("_id email name role status").lean();
    if (!target) {
      return NextResponse.json({ error: "User not found.", code: "NOT_FOUND" }, { status: 404 });
    }

    const activeAdminCount = await User.countDocuments({
      role: "admin",
      status: { $ne: "suspended" },
    });

    const guard = validateAdminUserGovernanceChange({
      actorUserId: gate.user!.id,
      targetUserId: target._id.toString(),
      targetCurrentRole: target.role,
      targetCurrentStatus: target.status ?? "active",
      nextRole: role,
      nextStatus: status,
      activeAdminCount,
    });

    if (!guard.ok) {
      return NextResponse.json(
        { error: guard.error, code: guard.code ?? "VALIDATION_ERROR" },
        { status: 400 }
      );
    }

    const updates: Record<string, string> = {};
    if (role) updates.role = role;
    if (status) updates.status = status;

    const updated = await User.findByIdAndUpdate(userId, { $set: updates }, { new: true })
      .select("_id name email role status createdAt")
      .lean();

    const changesSummary = [
      role ? `role: ${target.role} -> ${role}` : null,
      status ? `status: ${target.status ?? "active"} -> ${status}` : null,
    ]
      .filter(Boolean)
      .join("; ");

    await recordAdminAudit({
      actorId: gate.user!.id,
      actorEmail: gate.user!.email,
      action: "update_user_governance",
      targetType: "user",
      targetId: target._id.toString(),
      summary: `Updated ${target.email}: ${changesSummary}`,
      changesSummary,
    });

    return NextResponse.json({
      user: {
        id: updated?._id.toString(),
        name: updated?.name,
        email: updated?.email,
        role: updated?.role,
        status: updated?.status ?? "active",
      },
    });
  } catch (err) {
    console.error("PATCH /api/admin/users error:", err);
    return NextResponse.json(
      { error: "Unable to update user account.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
