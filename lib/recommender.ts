import type { IStyle } from "@/models/Style";

export interface UserStyleProfile {
  faceShape: string;
  hairTexture: string; // may be "unknown"
  hairLength: string; // may be "unknown"
  hairDensity: string; // may be "unknown"
  maintenanceLevel: "low" | "medium" | "high";
  styleVibe: string;
  beardPresence?: boolean | "unknown";
  beardPreference?: string;
}

export interface RankedStyleResult {
  style: IStyle & { _id: string };
  rank: number;
  matchScore: number; // 0..100
  scoreBreakdown: {
    faceShape: number; // max 30
    hairTexture: number; // max 25
    lengthAndDensity: number; // max 20
    maintenance: number; // max 15
    vibeAndPairing: number; // max 10
  };
  unknownTraitsUsed: string[];
  deterministicExplanation: string;
  limitationsNote?: string;
}

/**
 * Transparent, deterministic multi-factor recommendation engine.
 * - Face shape alone is NEVER treated as definitive (weighted 30% alongside texture,
 *   length/density, maintenance, and vibe/beard compatibility).
 * - Unknown characteristics ("unknown" / "inconclusive") receive neutral midpoint scores
 *   and are surfaced explicitly instead of silently defaulting to "wavy" or "medium".
 */
export function rankStylesForProfile(
  candidates: Array<IStyle & { _id: string }>,
  profile: UserStyleProfile,
  options?: { limit?: number; selectedHairstylePairedBeardSlugs?: string[] }
): RankedStyleResult[] {
  const limit = options?.limit ?? 4;
  const pairedSlugs = new Set(options?.selectedHairstylePairedBeardSlugs ?? []);

  const unknownFace = !profile.faceShape || profile.faceShape === "inconclusive" || profile.faceShape === "unknown";
  const unknownTexture = !profile.hairTexture || profile.hairTexture === "unknown";
  const unknownLength = !profile.hairLength || profile.hairLength === "unknown";
  const unknownDensity = !profile.hairDensity || profile.hairDensity === "unknown";

  const unknownTraitsUsed: string[] = [];
  if (unknownFace) unknownTraitsUsed.push("face shape");
  if (unknownTexture) unknownTraitsUsed.push("hair texture");
  if (unknownLength) unknownTraitsUsed.push("hair length");
  if (unknownDensity) unknownTraitsUsed.push("hair density");

  const scored = candidates.map((style) => {
    // 1. Face Shape Compatibility (30 pts; neutral 18 if inconclusive/unknown)
    const faceMatch = !unknownFace && style.suitableFaceShapes.includes(profile.faceShape);
    const faceScore = unknownFace ? 18 : faceMatch ? 30 : 10;

    // 2. Hair Texture Compatibility (25 pts; neutral 15 if unknown)
    const textureMatch = !unknownTexture && style.suitableTextures.includes(profile.hairTexture);
    const textureScore = unknownTexture ? 15 : textureMatch ? 25 : 8;

    // 3. Hair Length & Density Feasibility (20 pts: 10 length + 10 density; neutral 6 each if unknown)
    const lengthMatch = !unknownLength && style.suitableLengths.includes(profile.hairLength);
    const densityMatch = !unknownDensity && style.suitableDensities.includes(profile.hairDensity);
    const lengthPts = unknownLength ? 6 : lengthMatch ? 10 : 4;
    const densityPts = unknownDensity ? 6 : densityMatch ? 10 : 4;
    const lengthAndDensityScore = lengthPts + densityPts;

    // 4. Maintenance Effort Alignment (15 pts)
    let maintenanceScore = 15;
    if (style.maintenanceLevel !== profile.maintenanceLevel) {
      const levels = { low: 0, medium: 1, high: 2 };
      const diff = Math.abs(levels[style.maintenanceLevel] - levels[profile.maintenanceLevel]);
      maintenanceScore = diff === 1 ? 9 : 3;
    }

    // 5. Style Vibe & Beard Pairing Compatibility (10 pts)
    const vibeMatch = style.styleVibes.includes(profile.styleVibe);
    const beardPairBonus = pairedSlugs.has(style.slug) ? 5 : 0;
    const vibeAndPairingScore = Math.min(10, (vibeMatch ? 7 : 3) + beardPairBonus);

    const matchScore =
      faceScore + textureScore + lengthAndDensityScore + maintenanceScore + vibeAndPairingScore;

    const reasons: string[] = [];
    if (faceMatch) reasons.push(`complements ${profile.faceShape} facial proportions`);
    if (textureMatch) reasons.push(`works naturally with ${profile.hairTexture} hair`);
    if (style.maintenanceLevel === profile.maintenanceLevel) {
      reasons.push(`matches your ${profile.maintenanceLevel}-maintenance routine`);
    }
    if (pairedSlugs.has(style.slug)) {
      reasons.push("pairs cleanly with your selected hairstyle");
    }

    const limitations: string[] = [];
    if (unknownTraitsUsed.length > 0) {
      limitations.push(
        `Scored with neutral weights for unconfirmed ${unknownTraitsUsed.join(", ")}.`
      );
    }
    if (!unknownLength && !lengthMatch) {
      limitations.push(
        `Best suited for ${style.suitableLengths.join("/")} length (may require growing out or trimming).`
      );
    }
    if (!unknownDensity && !densityMatch) {
      limitations.push(
        `Typically performs best on ${style.suitableDensities.join("/")} density hair.`
      );
    }

    const deterministicExplanation =
      reasons.length > 0
        ? `${style.name} ${reasons.join(", ")}.`
        : `${style.name} is a versatile option that can be adapted by your barber or stylist.`;

    return {
      style,
      rank: 0,
      matchScore,
      scoreBreakdown: {
        faceShape: faceScore,
        hairTexture: textureScore,
        lengthAndDensity: lengthAndDensityScore,
        maintenance: maintenanceScore,
        vibeAndPairing: vibeAndPairingScore,
      },
      unknownTraitsUsed,
      deterministicExplanation,
      limitationsNote: limitations.length > 0 ? limitations.join(" ") : undefined,
    };
  });

  scored.sort((a, b) => b.matchScore - a.matchScore || a.style.name.localeCompare(b.style.name));

  return scored.slice(0, limit).map((item, idx) => ({
    ...item,
    rank: idx + 1,
  }));
}
