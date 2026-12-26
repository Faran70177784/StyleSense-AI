import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { ensureSalonsSeeded } from "@/lib/salons-seed";
import { getSystemConfig } from "@/lib/system-config";
import { SALON_CITIES, SalonPartner } from "@/models/SalonPartner";

export async function GET(req: NextRequest) {
  try {
    const config = await getSystemConfig();
    if (!config.enableSalonDirectory) {
      return NextResponse.json(
        {
          enabled: false,
          salons: [],
          total: 0,
          cities: SALON_CITIES,
          message: "The Pakistan Salon Directory is temporarily paused by an administrator.",
        },
        { status: 200 }
      );
    }

    await connectDB();
    await ensureSalonsSeeded();

    const { searchParams } = new URL(req.url);
    const city = (searchParams.get("city") || "").trim();
    const category = (searchParams.get("category") || "").trim();
    const bookingType = (searchParams.get("bookingType") || "").trim();
    const priceTier = (searchParams.get("priceTier") || "").trim();
    const specialty = (searchParams.get("specialty") || "").trim();
    const search = (searchParams.get("search") || "").trim();

    const filter: Record<string, unknown> = { status: "approved" };
    if (city && city !== "all" && (SALON_CITIES as readonly string[]).includes(city)) {
      // Include Nationwide online booking marketplaces when filtering a specific city if requested?
      // Keep strict city match unless user selects Nationwide or All Pakistan.
      filter.city = city;
    }
    if (category === "mens" || category === "womens" || category === "unisex") {
      filter.category = category === "unisex" ? "unisex" : { $in: [category, "unisex"] };
    }
    if (
      bookingType === "direct_web" ||
      bookingType === "whatsapp" ||
      bookingType === "platform_marketplace"
    ) {
      filter.bookingType = bookingType;
    }
    if (priceTier === "budget" || priceTier === "mid" || priceTier === "luxury") {
      filter.priceTier = priceTier;
    }
    if (specialty) {
      const escaped = specialty.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.specialties = { $elemMatch: { $regex: escaped, $options: "i" } };
    }
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { name: { $regex: escaped, $options: "i" } },
        { city: { $regex: escaped, $options: "i" } },
        { area: { $regex: escaped, $options: "i" } },
        { address: { $regex: escaped, $options: "i" } },
        { specialties: { $elemMatch: { $regex: escaped, $options: "i" } } },
      ];
    }

    const docs = await SalonPartner.find(filter)
      .sort({ isFeatured: -1, isVerified: -1, outboundClicks: -1, name: 1 })
      .select("-submittedByEmail")
      .lean();

    const salons = docs.map((d) => ({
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
      outboundClicks: d.outboundClicks ?? 0,
      lastVerifiedAt: d.lastVerifiedAt ? new Date(d.lastVerifiedAt).toISOString() : null,
    }));

    return NextResponse.json({
      enabled: true,
      salons,
      total: salons.length,
      cities: SALON_CITIES,
    });
  } catch (error) {
    console.error("GET /api/salons failed:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json(
      { error: "Unable to load Pakistan salon directory right now." },
      { status: 500 }
    );
  }
}
