import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { recordAdminAudit } from "@/lib/admin-audit";
import { connectDB } from "@/lib/db";
import {
  AdminSalonCreateSchema,
  ensureSalonsSeeded,
  slugifySalonName,
} from "@/lib/salons-seed";
import { SalonPartner } from "@/models/SalonPartner";

export async function GET(req: NextRequest) {
  const gate = await requireAdmin();
  if (gate.error || !gate.user) return gate.error!;

  try {
    await connectDB();
    await ensureSalonsSeeded();

    const { searchParams } = new URL(req.url);
    const status = (searchParams.get("status") || "all").trim();
    const city = (searchParams.get("city") || "all").trim();

    const filter: Record<string, unknown> = {};
    if (status === "approved" || status === "pending" || status === "archived") {
      filter.status = status;
    }
    if (city && city !== "all") {
      filter.city = city;
    }

    const [docs, countsAgg] = await Promise.all([
      SalonPartner.find(filter).sort({ status: 1, isFeatured: -1, createdAt: -1 }).lean(),
      SalonPartner.aggregate<{ _id: string; count: number; clicks: number }>([
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
            clicks: { $sum: "$outboundClicks" },
          },
        },
      ]),
    ]);

    const summary = {
      approved: 0,
      pending: 0,
      archived: 0,
      totalClicks: 0,
    };
    for (const row of countsAgg) {
      if (row._id === "approved") summary.approved = row.count;
      if (row._id === "pending") summary.pending = row.count;
      if (row._id === "archived") summary.archived = row.count;
      summary.totalClicks += row.clicks || 0;
    }

    return NextResponse.json({
      salons: docs.map((d) => ({
        id: d._id.toString(),
        slug: d.slug,
        name: d.name,
        city: d.city,
        area: d.area,
        address: d.address,
        category: d.category,
        bookingType: d.bookingType,
        bookingUrl: d.bookingUrl,
        websiteUrl: d.websiteUrl ?? null,
        whatsappNumber: d.whatsappNumber ?? null,
        googleMapsUrl: d.googleMapsUrl ?? null,
        priceTier: d.priceTier,
        startingPricePkr: d.startingPricePkr ?? null,
        specialties: d.specialties ?? [],
        description: d.description ?? "",
        isVerified: Boolean(d.isVerified),
        isFeatured: Boolean(d.isFeatured),
        status: d.status,
        outboundClicks: d.outboundClicks ?? 0,
        submittedByEmail: d.submittedByEmail ?? null,
        lastVerifiedAt: d.lastVerifiedAt ? new Date(d.lastVerifiedAt).toISOString() : null,
        createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : null,
      })),
      summary,
    });
  } catch (error) {
    console.error("GET /api/admin/salons failed:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "Failed to load salons." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const gate = await requireAdmin();
  if (gate.error || !gate.user) return gate.error!;

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = AdminSalonCreateSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid salon payload." },
      { status: 400 }
    );
  }

  try {
    await connectDB();
    const baseSlug = parsed.data.slug || slugifySalonName(parsed.data.name, parsed.data.city);
    const existing = await SalonPartner.findOne({ slug: baseSlug }).select("_id").lean();
    if (existing) {
      return NextResponse.json(
        { error: "A salon with this slug already exists." },
        { status: 409 }
      );
    }

    const created = await SalonPartner.create({
      ...parsed.data,
      slug: baseSlug,
      websiteUrl: parsed.data.websiteUrl ?? parsed.data.bookingUrl,
      googleMapsUrl:
        parsed.data.googleMapsUrl ??
        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${parsed.data.name} ${parsed.data.area} ${parsed.data.city}`
        )}`,
      status: parsed.data.status ?? "approved",
      isVerified: parsed.data.isVerified ?? true,
      isFeatured: parsed.data.isFeatured ?? false,
      lastVerifiedAt: new Date(),
    });

    await recordAdminAudit({
      actorId: gate.user.id,
      actorEmail: gate.user.email,
      action: "create_salon_partner",
      targetType: "salon",
      targetId: created._id.toString(),
      summary: `Created salon partner "${created.name}" (${created.city}) with status ${created.status}`,
      changesSummary: `status=${created.status}, verified=${created.isVerified}, featured=${created.isFeatured}`,
    });

    return NextResponse.json(
      {
        salon: {
          id: created._id.toString(),
          slug: created.slug,
          name: created.name,
          city: created.city,
          status: created.status,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/admin/salons failed:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "Failed to create salon partner." }, { status: 500 });
  }
}
