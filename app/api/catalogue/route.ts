import { NextResponse } from "next/server";
import { ensureCatalogueSeeded } from "@/lib/catalogue-seed";
import { connectDB, isDatabaseConfigured } from "@/lib/db";
import { Style } from "@/models/Style";
import { SEED_STYLES } from "@/lib/style-catalogue-data";

function filterStaticCatalogue(params: {
  category: string | null;
  faceShape: string | null;
  texture: string | null;
  maintenance: string | null;
  q: string;
}) {
  const { category, faceShape, texture, maintenance, q } = params;
  return SEED_STYLES.filter((s) => {
    if (category && category !== "all" && s.category !== category) return false;
    if (faceShape && faceShape !== "all" && !s.suitableFaceShapes.includes(faceShape)) {
      return false;
    }
    if (texture && texture !== "all" && !s.suitableTextures.includes(texture)) return false;
    if (maintenance && maintenance !== "all" && s.maintenanceLevel !== maintenance) return false;
    if (q && !s.name.toLowerCase().includes(q) && !s.description.toLowerCase().includes(q)) {
      return false;
    }
    return true;
  }).map((s) => ({ ...s, _id: s.slug }));
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category");
  const faceShape = searchParams.get("faceShape");
  const texture = searchParams.get("texture");
  const maintenance = searchParams.get("maintenance");
  const q = searchParams.get("q")?.trim().toLowerCase() ?? "";

  try {
    // If DB is not configured, serve the read-only curated catalogue
    if (!isDatabaseConfigured()) {
      return NextResponse.json({
        styles: filterStaticCatalogue({ category, faceShape, texture, maintenance, q }),
        source: "static_catalogue",
      });
    }

    await connectDB();

    // Additively insert any new curated styles missing from MongoDB without wiping existing records
    await ensureCatalogueSeeded();

    const filter: Record<string, unknown> = { isActive: { $ne: false } };
    if (category && category !== "all") filter.category = category;
    if (faceShape && faceShape !== "all") filter.suitableFaceShapes = faceShape;
    if (texture && texture !== "all") filter.suitableTextures = texture;
    if (maintenance && maintenance !== "all") filter.maintenanceLevel = maintenance;
    if (q) {
      filter.$or = [
        { name: { $regex: q, $options: "i" } },
        { description: { $regex: q, $options: "i" } },
      ];
    }

    const styles = await Style.find(filter).sort({ category: 1, name: 1 }).lean();
    return NextResponse.json({
      styles: styles.map((s) => ({ ...s, _id: s._id.toString() })),
      source: "mongodb",
    });
  } catch (err) {
    console.error("GET /api/catalogue fallback to static catalogue:", err);
    return NextResponse.json({
      styles: filterStaticCatalogue({ category, faceShape, texture, maintenance, q }),
      source: "static_catalogue",
    });
  }
}
