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
  secondaryFaceShape?: string;
  faceConfidencePct?: number; // 0..100 soft posterior probability
  secondaryConfidencePct?: number; // 0..100
  hairTexture: string; // may be "unknown"
  hairLength: string; // may be "unknown"
  hairDensity: string; // may be "unknown"
  currentColor?: string;
  maintenanceLevel: "low" | "medium" | "high";
  styleVibe: string;
  beardPresence?: boolean | "unknown";
  beardPreference?: string;
  ratios?: FaceProportionRatios;
  /** Optional anonymized aggregated satisfaction tie-breakers keyed by style slug or ID, bounded [-3, +3] */
  feedbackSignals?: Record<string, number>;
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
  blendedWithSecondary?: boolean;
  feedbackAdjustment?: number;
  deterministicExplanation: string;
  limitationsNote?: string;
}

/**
 * Computes bounded (±3 pts) anonymized satisfaction tie-breakers from aggregated
 * positive/negative feedback counts using Laplace damping (zero PII).
 */
export function computeBoundedFeedbackDelta(positiveCount: number, negativeCount: number): number {
  const total = positiveCount + negativeCount;
  if (total <= 0) return 0;
  const raw = ((positiveCount - negativeCount) / (total + 4)) * 4;
  return Math.max(-3, Math.min(3, Math.round(raw)));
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

  const hasSecondaryBlend =
    !unknownFace &&
    typeof profile.faceConfidencePct === "number" &&
    profile.faceConfidencePct < 72 &&
    Boolean(profile.secondaryFaceShape) &&
    profile.secondaryFaceShape !== "inconclusive" &&
    profile.secondaryFaceShape !== "unknown" &&
    profile.secondaryFaceShape !== profile.faceShape;

  const primaryBlendWeight = hasSecondaryBlend
    ? Math.max(
        0.5,
        Math.min(
          0.72,
          (profile.faceConfidencePct ?? 60) /
            Math.max(1, (profile.faceConfidencePct ?? 60) + (profile.secondaryConfidencePct ?? 100 - (profile.faceConfidencePct ?? 60)))
        )
      )
    : 1;
  const secondaryBlendWeight = 1 - primaryBlendWeight;

  const scored = candidates.map((style) => {
    // 1. Face Shape Compatibility (30 pts; neutral 18 if inconclusive/unknown)
    // When primary confidence < 72%, proportionally blend primary & secondary shapes
    const primaryFaceMatch = !unknownFace && style.suitableFaceShapes.includes(profile.faceShape);
    const primaryFacePts = unknownFace ? 18 : primaryFaceMatch ? 30 : 10;
    const secondaryFaceMatch =
      hasSecondaryBlend && Boolean(profile.secondaryFaceShape) && style.suitableFaceShapes.includes(profile.secondaryFaceShape!);
    const secondaryFacePts = secondaryFaceMatch ? 30 : 10;
    const faceScore = hasSecondaryBlend
      ? Math.round(primaryBlendWeight * primaryFacePts + secondaryBlendWeight * secondaryFacePts)
      : primaryFacePts;

    // 2. Hair Texture Compatibility (25 pts; neutral 15 if unknown; stronger 3-pt mismatch demotion)
    const textureMatch = !unknownTexture && style.suitableTextures.includes(profile.hairTexture);
    const textureScore = unknownTexture ? 15 : textureMatch ? 25 : 3;

    // 3. Hair Length & Density Feasibility (20 pts: 10 length + 10 density; neutral 6 each if unknown)
    const lengthMatch = !unknownLength && style.suitableLengths.includes(profile.hairLength);
    const densityMatch = !unknownDensity && style.suitableDensities.includes(profile.hairDensity);
    const lengthPts = unknownLength ? 6 : lengthMatch ? 10 : 3;
    const densityPts = unknownDensity ? 6 : densityMatch ? 10 : 1;
    const isHighVolumeCut = /quiff|pompadour|flow|mullet|wolf|shag|curtain|afro|spiky/i.test(style.name);
    const thinHighVolumePenalty =
      !unknownDensity && profile.hairDensity === "thin" && !densityMatch && isHighVolumeCut ? 4 : 0;
    const lengthAndDensityScore = Math.max(0, lengthPts + densityPts - thinHighVolumePenalty);

    // 4. Maintenance Effort Alignment (15 pts; steeper penalty for 2-tier mismatch)
    let maintenanceScore = 15;
    if (style.maintenanceLevel !== profile.maintenanceLevel) {
      const levels = { low: 0, medium: 1, high: 2 };
      const diff = Math.abs(levels[style.maintenanceLevel] - levels[profile.maintenanceLevel]);
      maintenanceScore = diff === 1 ? 8 : 1;
    }

    // 5. Style Vibe & Beard Pairing Compatibility (10 pts)
    const vibeMatch = style.styleVibes.includes(profile.styleVibe);
    const beardPairBonus = pairedSlugs.has(style.slug) ? 5 : 0;
    const vibeAndPairingScore = Math.min(10, (vibeMatch ? 7 : 3) + beardPairBonus);

    // 6. Optional bounded anonymized satisfaction tie-breaker (±3 pts)
    const rawFeedback =
      profile.feedbackSignals?.[style.slug] ?? profile.feedbackSignals?.[style._id] ?? 0;
    const feedbackAdjustment = Math.max(-3, Math.min(3, Math.round(rawFeedback)));

    const matchScore = Math.max(
      0,
      Math.min(
        100,
        faceScore + textureScore + lengthAndDensityScore + maintenanceScore + vibeAndPairingScore + feedbackAdjustment
      )
    );

    const reasons: string[] = [];
    if (hasSecondaryBlend && primaryFaceMatch && secondaryFaceMatch) {
      reasons.push(`complements both ${profile.faceShape} and ${profile.secondaryFaceShape} facial proportions`);
    } else if (primaryFaceMatch) {
      reasons.push(`complements ${profile.faceShape} facial proportions`);
    } else if (hasSecondaryBlend && secondaryFaceMatch) {
      reasons.push(`aligns cleanly with your secondary ${profile.secondaryFaceShape} proportions`);
    }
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
    if (!unknownTexture && !textureMatch) {
      limitations.push(
        `Designed primarily for ${style.suitableTextures.join("/")} texture (extra styling prep needed on ${profile.hairTexture} hair).`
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
      blendedWithSecondary: hasSecondaryBlend,
      feedbackAdjustment,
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
    mustacheStyle?: string | null;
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
  const mustacheClean = options?.mustacheStyle?.trim();
  const hasBeard = Boolean(beardNameClean) && beardNameClean!.toLowerCase() !== "clean-shaven";
  const hasMustache = Boolean(mustacheClean) && mustacheClean!.toLowerCase() !== "clean-shaven";

  const mustachePart = hasMustache
    ? `Mustache: ${mustacheClean} trimmed neatly above the upper lip line.`
    : mustacheClean
    ? "Mustache: clean-shaven upper lip."
    : "";

  const effectiveBeard =
    options?.beardDetails ||
    spec.beardDetails ||
    (hasBeard
      ? `${beardNameClean}: neatly tapered cheeklines, upper-lip mustache trim clear of lip border, and crisp two-finger neckline`
      : "Clean-shaven jaw finish or 2mm ultra-neat shadow with crisp sideburn blend and razor-clean neck");

  const beardAndMustacheTrim =
    !hasBeard && beardNameClean?.toLowerCase() === "clean-shaven"
      ? hasMustache
        ? `Clean-shaven jawline paired with a ${mustacheClean} mustache cleanly lined above the upper lip.`
        : "Clean-shaven jawline and upper lip with tapered mid-ear sideburns."
      : `${effectiveBeard}.${mustachePart ? ` ${mustachePart}` : ""}`;

  const noteTail = options?.customNotes?.trim() ? ` (${options.customNotes.trim()})` : "";
  const faceNote =
    options?.faceShape && options.faceShape !== "inconclusive"
      ? ` to balance my ${options.faceShape} face proportions`
      : "";

  const facialHairChairPhrase = hasBeard
    ? `a crisp ${beardNameClean}${hasMustache ? ` with a ${mustacheClean} mustache` : ""}`
    : hasMustache
    ? `clean cheeks with a ${mustacheClean} mustache`
    : "clean natural sideburns";

  const readThisToBarber =
    style.category === "beard"
      ? `"Please shape my beard into a ${style.name} keeping ${spec.topLength} with ${spec.fadeType.toLowerCase()}.${noteTail ? ` Extra note:${noteTail}.` : ""} Trim the mustache ${hasMustache ? `into a ${mustacheClean} style` : "neatly"} above my upper lip and set a crisp neckline two fingers above my Adam's apple."`
      : `"I'd like a ${style.name}${faceNote}: keep the top around ${spec.topLength} with ${spec.topStyle.toLowerCase()}, and blend the sides using a ${spec.fadeType.toLowerCase()}. Keep ${spec.backStyle.toLowerCase()} at the nape and align ${facialHairChairPhrase}${noteTail}."`;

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

  const hasBlend =
    typeof profile.faceConfidencePct === "number" &&
    profile.faceConfidencePct < 72 &&
    Boolean(profile.secondaryFaceShape) &&
    profile.secondaryFaceShape !== shapeLabel;
  const confDescriptor =
    typeof profile.faceConfidencePct === "number"
      ? hasBlend
        ? ` (${profile.faceConfidencePct}% confidence · blended with ${profile.secondaryFaceShape} ${
            profile.secondaryConfidencePct ?? Math.max(1, 100 - profile.faceConfidencePct)
          }%)`
        : ` (${profile.faceConfidencePct}% confidence)`
      : "";

  const textureReason =
    !profile.hairTexture || profile.hairTexture === "unknown"
      ? `Supports adaptable styling with ${densityLabel} hair density around ${spec.topLength} on top (confirm hair texture for refined texture weighting).`
      : (ranked.scoreBreakdown.hairTexture ?? 0) >= 18
      ? `Works naturally with your ${textureLabel} texture and ${densityLabel} hair density for controlled shape using ${spec.topLength} on top.`
      : `Can be adapted to your ${textureLabel} texture and ${densityLabel} density using sea-salt spray or curl-enhancing cream with textured point-cutting at ${spec.topLength}.`;

  const whyThisSuitsYou: string[] = [
    ratios?.lengthToWidth
      ? `Balances your ${shapeLabel} face profile${confDescriptor} (${ratios.lengthToWidth.toFixed(2)} length-to-width ratio) by placing volume cleanly on the ${style.category === "beard" ? "lower jaw" : "crown"} without widening cheeks.`
      : `Tailored to your ${shapeLabel} face geometry${confDescriptor} so crown height and side taper maintain visual balance.`,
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

export interface ManualComboFitResult {
  score: number; // 0..100
  badge: string;
  tip: string;
  effectLine: string;
}

const FACE_SHAPE_FIT_TIPS: Record<string, string> = {
  oval: "your balanced oval proportions handle almost any fade height cleanly",
  round: "keep sides tapered #1–#2 with slight crown height to elongate your silhouette",
  square: "soften temple weight and keep a subtle tapered jaw fade for refined structure",
  oblong: "avoid excessive vertical height on top; light fringe or side weight balances length",
  heart: "keep sides tapered #1–#2 to balance upper width and add subtle lower-jaw weight",
  diamond: "preserve soft temple fullness and textured brow framing to harmonize cheekbones",
};

/**
 * Computes a real-time deterministic Manual Fit Score & Advisory Badge for any user-selected
 * haircut + beard + mustache combo against their detected face shape and hair texture.
 */
export function evaluateManualComboFit(input: {
  hairstyle: {
    name: string;
    suitableFaceShapes?: string[];
    suitableTextures?: string[];
    suitableDensities?: string[];
    barberSpec?: Partial<IBarberSpec>;
  };
  beardName?: string | null;
  mustacheStyle?: string | null;
  faceShape?: string | null;
  hairTexture?: string | null;
  hairDensity?: string | null;
}): ManualComboFitResult {
  const shape = (input.faceShape || "").toLowerCase();
  const validShape = FACE_SHAPE_FIT_TIPS[shape] ? shape : "";
  const texture = (input.hairTexture || "").toLowerCase();
  const density = (input.hairDensity || "").toLowerCase();

  let score = 62;
  const shapes = input.hairstyle.suitableFaceShapes ?? [];
  const textures = input.hairstyle.suitableTextures ?? [];
  const densities = input.hairstyle.suitableDensities ?? [];

  if (validShape) {
    score += shapes.includes(validShape) ? 20 : -6;
  } else {
    score += 8;
  }

  if (texture && texture !== "unknown") {
    score += textures.includes(texture) ? 11 : -5;
  } else {
    score += 5;
  }

  if (density && density !== "unknown") {
    score += densities.includes(density) ? 5 : -3;
  }

  const beardLower = (input.beardName || "").toLowerCase();
  const hasBeard = Boolean(beardLower) && beardLower !== "clean-shaven";
  if (validShape === "heart" || validShape === "diamond" || validShape === "round") {
    score += hasBeard ? 4 : -1;
  } else if (validShape === "oblong" && beardLower.includes("full")) {
    score -= 4;
  } else if (validShape === "oval" || validShape === "square") {
    score += 2;
  }

  const bounded = Math.max(42, Math.min(98, Math.round(score)));
  const shapeLabel = validShape
    ? `${validShape.charAt(0).toUpperCase()}${validShape.slice(1)} Face`
    : "Your Profile";

  const badge = `${bounded}% Fit for ${shapeLabel}`;
  const tip = validShape
    ? `Tip: ${FACE_SHAPE_FIT_TIPS[validShape]}.`
    : "Tip: confirm your face scan for sharper proportion-matched guidance.";

  const mustacheSuffix =
    input.mustacheStyle && input.mustacheStyle.toLowerCase() !== "clean-shaven"
      ? ` + ${input.mustacheStyle} mustache`
      : "";
  const beardLabel = hasBeard ? input.beardName : "Clean-Shaven";
  const fadeHint = input.hairstyle.barberSpec?.fadeType
    ? ` with ${input.hairstyle.barberSpec.fadeType.toLowerCase()}`
    : "";

  const effectLine = `Frames ${shapeLabel.toLowerCase()} using ${input.hairstyle.name}${fadeHint} paired with ${beardLabel}${mustacheSuffix}.`;

  return { score: bounded, badge, tip, effectLine };
}
