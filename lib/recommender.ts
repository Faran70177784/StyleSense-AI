import type { IBarberSpec, IStyle } from "@/models/Style";
import type { IBarberExecutionBlueprint } from "@/models/BarberCard";
import type { IFaceEnhancementCoach, IStyleDecisionSummary } from "@/models/Recommendation";

export interface FaceProportionRatios {
  lengthToWidth?: number;
  foreheadToJaw?: number;
  cheekboneToJaw?: number;
  chinAngleDeg?: number;
}

export interface UserStyleProfile {
  faceShape: string;
  hairTexture: string; // may be "unknown"
  hairLength: string; // may be "unknown"
  hairDensity: string; // may be "unknown"
  currentColor?: string;
  maintenanceLevel: "low" | "medium" | "high";
  styleVibe: string;
  beardPresence?: boolean | "unknown";
  beardPreference?: string;
  ratios?: FaceProportionRatios;
}

export interface StyleSpecSource {
  name: string;
  category?: string;
  pairedBeardSlugs?: string[];
  barberSpec: IBarberSpec;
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

const FACE_COACH_PROFILES: Record<
  string,
  {
    summary: string;
    volumePlacement: string;
    foreheadFraming: string;
    jawBeardAngles: string;
    eyebrowGrooming: string;
    necklineSideburns: string;
  }
> = {
  oval: {
    summary: "Balanced vertical-to-horizontal ratios with smooth temple-to-jaw curves.",
    volumePlacement: "Keep natural 1.5–3 in crown volume; avoid excessive top height that elongates proportions.",
    foreheadFraming: "Light textured fringe or swept-off-face parting preserves natural symmetry.",
    jawBeardAngles: "Short boxed beard (3–5 mm) or tapered stubble accents jaw definition cleanly.",
    eyebrowGrooming: "Maintain natural soft arch; stray middle hairs cleaned with zero sharp narrowing.",
    necklineSideburns: "Keep sideburns tapered mid-ear and beard neckline two fingers above the Adam's apple.",
  },
  round: {
    summary: "Similar width and length with softer cheek curves that benefit from vertical angles.",
    volumePlacement: "Build vertical lift on the crown (2.5–3.5 in) while keeping temples tight (#0.5→#2).",
    foreheadFraming: "Diagonal or slightly off-center fringe creates vertical elongation instead of width.",
    jawBeardAngles: "Tighter cheek fade (#1.5) with slightly fuller 5–7 mm chin anchor sharpens jaw angles.",
    eyebrowGrooming: "Slightly crisp outer brow tail adds subtle upper-face angularity.",
    necklineSideburns: "Tapered high-to-mid sideburns and slightly V-angled chin contour elongate the jaw.",
  },
  square: {
    summary: "Strong broad forehead and angular jaw width ready for structured or lightly softened framing.",
    volumePlacement: "Controlled medium top height keeps proportions strong without boxing out the temples.",
    foreheadFraming: "Point-cut texture or soft side sweep balances strong brow geometry.",
    jawBeardAngles: "Light designer stubble (2–4 mm) or subtle rounded chin taper highlights the jawline without hiding it.",
    eyebrowGrooming: "Natural straight-to-subtle arch complements an angular brow bone cleanly.",
    necklineSideburns: "Blended mid-ear sideburns into a razor-clean two-finger neckline prevent bulk at jaw corners.",
  },
  oblong: {
    summary: "Elongated vertical axis benefiting from side balance and brow-breaking fringe texture.",
    volumePlacement: "Keep crown height restrained (1.2–2 in) and leave conservative temple fullness (#2→#3 sides).",
    foreheadFraming: "Textured French or curtain fringe visually shortens tall forehead spans.",
    jawBeardAngles: "Keep beard length uniform and compact (2–4 mm) at the chin so vertical length isn't extended.",
    eyebrowGrooming: "Straighter horizontal brow line breaks vertical height gently.",
    necklineSideburns: "Avoid high skin fades; scissor-tapered sideburns add horizontal cheekbone width.",
  },
  heart: {
    summary: "Wider forehead/cheekbone upper half tapering into a narrower pointed chin.",
    volumePlacement: "Medium crown texture without puffy sides keeps forehead balance proportional.",
    foreheadFraming: "Side-swept textured fringe softens wider temple corners cleanly.",
    jawBeardAngles: "Leave slightly fuller density along lower jaw corners and chin (4–6 mm) to add lower-third weight.",
    eyebrowGrooming: "Controlled clean tail avoids emphasizing upper-face width.",
    necklineSideburns: "Keep sideburns softly blended into the lower cheek rather than razor-sharp.",
  },
  diamond: {
    summary: "Prominent cheekbones with narrower forehead and chin lines.",
    volumePlacement: "Add subtle texture and width across the front hairline (2–3 in) to balance cheekbones.",
    foreheadFraming: "Textured forward crop or airy fringe widens a narrower forehead optically.",
    jawBeardAngles: "Fuller boxed jawline or short goatee adds breadth to a narrower chin tip.",
    eyebrowGrooming: "Soft natural arch without over-thinning balances high cheekbones.",
    necklineSideburns: "Scissor-tapered sides rather than ultra-tight high skin fades maintain balanced temples.",
  },
};

function inferClipperProgression(spec: IBarberSpec, category?: string): string {
  if (category === "women_hair") {
    return "Scissor-over-comb perimeter refinement with subtle #2–#3 nape cleanup where tapered; no high clipper fade.";
  }
  if (category === "beard") {
    return `Beard guard progression: ${spec.topLength}; blend cheeks smoothly down to ${spec.fadeType.toLowerCase()}.`;
  }
  const fade = spec.fadeType.toLowerCase();
  if (fade.includes("skin") || fade.includes("drop")) {
    return `#0.5 to foil skin fade at hairline transitioning smoothly through #1.5 into #2/#3 around the parietal ridge (${spec.fadeType}).`;
  }
  if (fade.includes("scissor")) {
    return `Conservative scissor-over-comb sides with #3–#4 low temple cleanup keeping natural bulk (${spec.sideStyle}).`;
  }
  return `#1.5 low-to-mid taper at temples and ear perimeter blending through #2/#3 into scissor length on top (${spec.fadeType}).`;
}

function inferTopScissorTechnique(spec: IBarberSpec, category?: string): string {
  if (category === "beard") {
    return `Freehand scissor sculpting to ${spec.topLength}; balance chin bulk vs cheek density without over-thinning.`;
  }
  return `Target ${spec.topLength} using ${spec.topStyle.toLowerCase()} with light point-cutting for natural movement and balanced weight.`;
}

function inferColorGuidance(currentColor?: string): {
  recommendedShade: string;
  undertoneGuidance: string;
} {
  const base = currentColor && currentColor !== "unknown" ? currentColor.trim() : "";
  if (!base) {
    return {
      recommendedShade: "Rich Natural Espresso / Neutral Chestnut",
      undertoneGuidance:
        "Stay within 1–2 levels of your natural root shade; warm chestnut enriches neutral/warm undertones while cool ash brown softens redness.",
    };
  }
  const lower = base.toLowerCase();
  if (lower.includes("black") || lower.includes("dark")) {
    return {
      recommendedShade: `${base} (or subtle Rich Espresso glaze)`,
      undertoneGuidance:
        "A low-contrast deep espresso or cool dark brown keeps regrowth seamless and emphasizes crisp hairline contrast.",
    };
  }
  if (lower.includes("blonde") || lower.includes("light")) {
    return {
      recommendedShade: `${base} (or Warm Honey / Neutral Beige tone)`,
      undertoneGuidance:
        "Lowlights 1 level deeper add natural texture separation around cropped edges and brow framing.",
    };
  }
  return {
    recommendedShade: `${base} with tonal dimension`,
    undertoneGuidance:
      "Preserve your natural base while enhancing contrast via subtle cool ash (warm skin) or warm chestnut (cool skin) highlights.",
  };
}

/**
 * Builds an explicit Step-by-Step Barber Execution Blueprint including a 2-sentence
 * spoken script tailored for chairside clarity.
 */
export function buildBarberExecutionBlueprint(
  style: StyleSpecSource,
  options?: {
    beardName?: string | null;
    beardDetails?: string | null;
    faceShape?: string | null;
    customNotes?: string | null;
  }
): IBarberExecutionBlueprint {
  const spec = style.barberSpec;
  const clipperGuardProgression = inferClipperProgression(spec, style.category);
  const topScissorTechnique = inferTopScissorTechnique(spec, style.category);
  const hairlineAndNape =
    style.category === "beard"
      ? `Natural razor-clean upper cheek border; neckline carved strictly two fingers above Adam's apple.`
      : `${spec.sideStyle}; ${spec.backStyle} with natural tapered sideburns around mid-ear.`;

  const beardNameClean = options?.beardName?.trim();
  const effectiveBeard =
    options?.beardDetails ||
    spec.beardDetails ||
    (beardNameClean && beardNameClean.toLowerCase() !== "clean-shaven"
      ? `${beardNameClean}: neatly tapered cheeklines, upper-lip mustache trim clear of lip border, and crisp two-finger neckline`
      : "Clean-shaven jaw finish or 2mm ultra-neat shadow with crisp sideburn blend and razor-clean neck");

  const beardAndMustacheTrim =
    beardNameClean && beardNameClean.toLowerCase() === "clean-shaven"
      ? "Clean-shaven jawline and upper lip with tapered mid-ear sideburns."
      : `${effectiveBeard}.`;

  const noteTail = options?.customNotes?.trim() ? ` (${options.customNotes.trim()})` : "";
  const faceNote =
    options?.faceShape && options.faceShape !== "inconclusive"
      ? ` to balance my ${options.faceShape} face proportions`
      : "";

  const readThisToBarber =
    style.category === "beard"
      ? `"Please shape my beard into a ${style.name} keeping ${spec.topLength} with ${spec.fadeType.toLowerCase()}.${noteTail ? ` Extra note:${noteTail}.` : ""} Trim the mustache neatly above my upper lip and set a crisp neckline two fingers above my Adam's apple."`
      : `"I'd like a ${style.name}${faceNote}: keep the top around ${spec.topLength} with ${spec.topStyle.toLowerCase()}, and blend the sides using a ${spec.fadeType.toLowerCase()}. Keep ${spec.backStyle.toLowerCase()} at the nape and align ${beardNameClean && beardNameClean.toLowerCase() !== "clean-shaven" ? `a crisp ${beardNameClean}` : "clean natural sideburns"}${noteTail}."`;

  return {
    clipperGuardProgression,
    topScissorTechnique,
    hairlineAndNape,
    beardAndMustacheTrim,
    readThisToBarber,
  };
}

/**
 * Generates an explicit Style Decision Summary predicting size/length, silhouette,
 * beard/mustache pairing, hair color tone, and 3-4 feature-linked reasons.
 */
export function buildStyleDecisionSummary(
  ranked: RankedStyleResult,
  profile: UserStyleProfile,
  pairedBeardName?: string | null
): IStyleDecisionSummary {
  const { style } = ranked;
  const spec = style.barberSpec;
  const ratios = profile.ratios;
  const shapeLabel =
    profile.faceShape && profile.faceShape !== "inconclusive" ? profile.faceShape : "balanced";
  const textureLabel =
    profile.hairTexture && profile.hairTexture !== "unknown" ? profile.hairTexture : "natural";
  const densityLabel =
    profile.hairDensity && profile.hairDensity !== "unknown" ? profile.hairDensity : "moderate";

  const resolvedBeard =
    pairedBeardName ||
    (style.category === "beard"
      ? style.name
      : style.pairedBeardSlugs?.length
      ? style.pairedBeardSlugs[0].replace(/-/g, " ")
      : "Clean-Shaven or Light Stubble");

  const colorTone = inferColorGuidance(profile.currentColor);

  const textureReason =
    !profile.hairTexture || profile.hairTexture === "unknown"
      ? `Supports adaptable styling with ${densityLabel} hair density around ${spec.topLength} on top (confirm hair texture for refined texture weighting).`
      : (ranked.scoreBreakdown.hairTexture ?? 0) >= 18
      ? `Works naturally with your ${textureLabel} texture and ${densityLabel} hair density for controlled shape using ${spec.topLength} on top.`
      : `Can be adapted to your ${textureLabel} texture and ${densityLabel} density using sea-salt spray or curl-enhancing cream with textured point-cutting at ${spec.topLength}.`;

  const whyThisSuitsYou: string[] = [
    ratios?.lengthToWidth
      ? `Balances your ${shapeLabel} face profile (${ratios.lengthToWidth.toFixed(2)} length-to-width ratio) by placing volume cleanly on the ${style.category === "beard" ? "lower jaw" : "crown"} without widening cheeks.`
      : `Tailored to your ${shapeLabel} face geometry so crown height and side taper maintain visual balance.`,
    ratios?.foreheadToJaw
      ? `Forehead-to-jaw proportion (${ratios.foreheadToJaw.toFixed(2)}) pairs naturally with ${spec.sideStyle.toLowerCase()} and ${spec.fadeType.toLowerCase()} contour.`
      : `Side framing (${spec.sideStyle.toLowerCase()}) keeps temple corners crisp from front and side angles.`,
    textureReason,
    `Aligned with your ${profile.maintenanceLevel}-maintenance routine (${spec.stylingInstructions.split(".")[0]}).`,
  ];

  const lookEffectSummary = `If you choose ${style.name}, it creates cleaner temple structure and stronger jawline contrast because ${spec.topStyle.toLowerCase()} pairs proportionally with a ${shapeLabel} profile and ${spec.fadeType.toLowerCase()} sides.`;

  return {
    hairSizeAndLength: {
      topLength: spec.topLength,
      sideTaper: `${spec.fadeType} · ${spec.sideStyle}`,
    },
    hairShapeAndSilhouette: `${spec.topStyle} · ${spec.backStyle}`,
    beardAndMustachePairing: {
      beardStyle: resolvedBeard,
      mustacheShape:
        resolvedBeard.toLowerCase().includes("clean")
          ? "Clean upper lip"
          : "Neat natural chevron tapered over upper lip line",
      cheekAndNeckline:
        spec.beardDetails || "Crisp cheek border & neckline two fingers above Adam's apple",
    },
    hairColorTone: colorTone,
    whyThisSuitsYou,
    lookEffectSummary,
  };
}

/**
 * Generates actionable "How to Enhance Your Facial Features" coaching grounded in measured
 * MediaPipe face ratios and confirmed grooming preferences.
 */
export function buildFaceEnhancementCoach(
  faceShape: string,
  ratios?: FaceProportionRatios
): IFaceEnhancementCoach {
  const key = FACE_COACH_PROFILES[faceShape] ? faceShape : "oval";
  const template = FACE_COACH_PROFILES[key];

  const proportionInsights: string[] = [template.summary];
  if (ratios?.lengthToWidth) {
    proportionInsights.push(
      `Measured length-to-width ratio ${ratios.lengthToWidth.toFixed(2)}${
        ratios.lengthToWidth >= 1.38
          ? " favors subtle forehead framing instead of excessive vertical spikes."
          : ratios.lengthToWidth <= 1.15
          ? " gains clean visual length from crown lift and tighter temples."
          : " supports versatile height-to-width balance."
      }`
    );
  }
  if (ratios?.foreheadToJaw && ratios?.cheekboneToJaw) {
    proportionInsights.push(
      `Forehead-to-jaw (${ratios.foreheadToJaw.toFixed(2)}) & cheekbone-to-jaw (${ratios.cheekboneToJaw.toFixed(2)}) ratios guide side taper height and chin beard weight.`
    );
  }

  return {
    faceShape: faceShape === "inconclusive" ? "balanced (unconfirmed)" : faceShape,
    proportionInsights,
    actionableTips: [
      {
        area: "Hair Volume Placement",
        title: "Crown vs. Temple Balance",
        guidance: template.volumePlacement,
      },
      {
        area: "Forehead & Framing",
        title: "Hairline & Fringe Direction",
        guidance: template.foreheadFraming,
      },
      {
        area: "Jawline & Beard Angles",
        title: "Beard Contour & Chin Weight",
        guidance: template.jawBeardAngles,
      },
      {
        area: "Eyebrow Grooming",
        title: "Clean Brow Architecture",
        guidance: template.eyebrowGrooming,
      },
      {
        area: "Neckline & Sideburns",
        title: "Perimeter Finish",
        guidance: template.necklineSideburns,
      },
    ],
  };
}
