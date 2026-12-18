import { SEED_STYLES } from "@/lib/style-catalogue-data";
import { Style } from "@/models/Style";

/**
 * Additively inserts any new curated styles missing from MongoDB by `slug`.
 * Never wipes, drops, or modifies existing Style documents so active IDs referenced
 * by user bookmarks, recommendations, or BarberCards remain untouched.
 */
export async function ensureCatalogueSeeded(): Promise<void> {
  const existing = await Style.find({}, { slug: 1 }).lean();
  const existingSlugs = new Set(existing.map((s) => s.slug));
  const missing = SEED_STYLES.filter((s) => !existingSlugs.has(s.slug));
  if (missing.length > 0) {
    await Style.insertMany(missing, { ordered: false }).catch(() => {
      // Ignore rare duplicate slug race on concurrent cold starts
    });
  }
}
