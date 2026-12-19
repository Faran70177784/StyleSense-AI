import fs from "node:fs";
import path from "node:path";
import { CelebrityLook } from "@/models";
import { SEED_CELEBRITIES, type SeedCelebrityItem } from "@/lib/celebrity-catalogue-data";

export interface CelebrityMatchProfile {
  faceShape?: string | null;
  secondaryFaceShape?: string | null;
  faceConfidencePct?: number | null;
  hairTexture?: string | null;
  genderFocus?: "mens" | "womens" | "all" | null;
}

export interface ScoredCelebrityLook extends SeedCelebrityItem {
  matchScore: number;
  matchesFaceShape: boolean;
  matchBadge: string | null;
  whyItSuitsYou: string;
}

/**
 * Additively seeds missing curated celebrity entries without wiping existing records.
 */
export async function ensureCelebritiesSeeded(): Promise<number> {
  const existing = await CelebrityLook.find({}, { slug: 1 }).lean();
  const existingSet = new Set(existing.map((c) => c.slug));
  const missing = SEED_CELEBRITIES.filter((c) => !existingSet.has(c.slug));
  if (missing.length > 0) {
    await CelebrityLook.insertMany(missing, { ordered: false }).catch(() => {});
  }
  return existing.length + missing.length;
}

function titleCase(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Deterministic Face-Shape & Texture matcher ranking celebrities tailored to the user's profile.
 */
export function scoreCelebrityLook(
  celeb: SeedCelebrityItem,
  profile?: CelebrityMatchProfile
): ScoredCelebrityLook {
  const primary = profile?.faceShape && profile.faceShape !== "inconclusive" ? profile.faceShape.toLowerCase() : null;
  const secondary =
    profile?.secondaryFaceShape && profile.secondaryFaceShape !== "inconclusive"
      ? profile.secondaryFaceShape.toLowerCase()
      : null;
  const texture =
    profile?.hairTexture && profile.hairTexture !== "unknown" ? profile.hairTexture.toLowerCase() : null;
  const genderFocus = profile?.genderFocus ?? null;

  let score = 55;
  let matchesFaceShape = false;
  let matchBadge: string | null = null;
  const reasons: string[] = [];

  if (primary) {
    if (celeb.faceShapes.includes(primary)) {
      score += 30;
      matchesFaceShape = true;
      matchBadge = `Matches Your ${titleCase(primary)} Face`;
      reasons.push(
        `Shares your ${primary} facial geometry, so ${celeb.hairStyleName.toLowerCase()} balances your forehead-to-jaw proportions cleanly`
      );
    } else if (secondary && celeb.faceShapes.includes(secondary)) {
      score += 18;
      matchesFaceShape = true;
      matchBadge = `Aligns With Secondary ${titleCase(secondary)} Shape`;
      reasons.push(
        `Aligns with your secondary ${secondary} facial proportions (${profile?.faceConfidencePct ? `borderline ${profile.faceConfidencePct}% primary` : "close proportion match"})`
      );
    } else {
      reasons.push(
        `Best known on ${celeb.faceShapes.join("/")} faces; ask your barber to adjust side taper height for your ${primary} proportions`
      );
    }
  } else {
    reasons.push(
      `Signature ${celeb.faceShapes.map(titleCase).join(" / ")} face-shape silhouette featuring ${celeb.hairSilhouette.toLowerCase()}`
    );
  }

  if (texture) {
    if (celeb.bestForTextures.includes(texture)) {
      score += 12;
      reasons.push(`works naturally with ${texture} hair texture`);
    } else {
      score -= 8;
      reasons.push(`designed primarily for ${celeb.bestForTextures.join("/")} hair (adaptable with styling prep)`);
    }
  }

  if (genderFocus && genderFocus !== "all") {
    if (celeb.genderFocus === genderFocus || celeb.genderFocus === "all") {
      score += 3;
    } else {
      score -= 12;
    }
  }

  const boundedScore = Math.max(25, Math.min(99, score));
  const whyItSuitsYou = `${reasons.join("; ")}.`;

  return {
    ...celeb,
    matchScore: boundedScore,
    matchesFaceShape,
    matchBadge,
    whyItSuitsYou,
  };
}

/**
 * Safely resolves and reads the cached local JPEG bytes for a celebrity reference portrait
 * (strict slug whitelist, zero path traversal, <= 512px ready for FLUX.2 input_image_1).
 */
export function loadCelebrityReferenceBuffer(slug: string): Buffer | null {
  const clean = slug.trim().toLowerCase();
  if (!/^[a-z0-9-]+$/.test(clean)) return null;
  const known = SEED_CELEBRITIES.find((c) => c.slug === clean);
  if (!known) return null;

  const fullPath = path.join(process.cwd(), "public", "celebrities", `${clean}.jpg`);
  if (!fs.existsSync(fullPath)) return null;
  return fs.readFileSync(fullPath);
}

export function getSeedCelebrityBySlug(slug: string): SeedCelebrityItem | null {
  const clean = slug.trim().toLowerCase();
  return SEED_CELEBRITIES.find((c) => c.slug === clean) ?? null;
}
