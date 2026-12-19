export type FaceShape = "oval" | "round" | "square" | "oblong" | "heart" | "diamond";
export type EstimatedFaceShapeResult = FaceShape | "inconclusive";

export interface FaceQualityChecks {
  faceCount: number;
  yawDeg: number;
  pitchDeg: number;
  rollDeg?: number;
  brightnessScore: number; // 0..1
  contrastScore?: number; // 0..1 face-region luminance std dev
  sharpnessScore?: number; // Laplacian variance heuristic (>= 25 is reasonably sharp)
  imageWidth: number;
  imageHeight: number;
  faceBoxCoverage: number; // face bbox area / image area
  expressionSmileRatio?: number; // mouth width / jaw width heuristic for neutral-expression stability
}

export interface CaptureQualitySummary {
  score: number; // 0..100
  warnings: string[];
  lightingOk: boolean;
  poseOk: boolean;
  framingOk: boolean;
  framesAveraged?: number;
}

export interface FacialRatios {
  lengthToWidth: number; // vertical face height / cheekbone width
  foreheadToJaw: number; // forehead width / jaw width
  cheekboneToJaw: number; // cheekbone width / jaw width
  chinAngleDeg: number; // lower-jaw to chin angle (degrees)
  jawTaper?: number; // derived (foreheadToJaw + cheekboneToJaw) / 2 when omitted
  chinSharpness?: number; // derived normalized chin sharpness (150 - chinAngleDeg) / 50 when omitted
}

export interface FaceBoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface AnalysisQualityFactors {
  faceVisibility: "good" | "fair" | "poor";
  headPose: "good" | "fair" | "poor";
  lighting: "good" | "fair" | "poor";
  sharpness: "good" | "fair" | "poor" | "not_measured";
  proportionReliability: "good" | "fair" | "low";
}

export interface FaceShapeEstimationResult {
  estimatedFaceShape: EstimatedFaceShapeResult;
  primaryShape: FaceShape;
  secondaryFaceShape: FaceShape;
  /** Soft posterior probability of primary shape (0..100) */
  confidencePct: number;
  /** Soft posterior probability of secondary shape (0..100) */
  secondaryConfidencePct: number;
  /** Integer percentages for all 6 shapes summing strictly to 100 */
  probabilitiesPct: Record<FaceShape, number>;
  /** Heuristic analysis-quality score (0.00–1.00), NOT a statistically calibrated clinical metric */
  confidence: number;
  analysisQuality: number;
  analysisQualityFactors: AnalysisQualityFactors;
  captureQuality: CaptureQualitySummary;
  isInconclusive: boolean;
  needsUserConfirmation: boolean;
  reasoning: string;
  disclaimer: string;
  scores: Record<FaceShape, number>;
}

/**
 * Physiological reference centroids across 5 facial proportion features:
 * - lw: vertical face length / cheekbone width
 * - fj: forehead width / jaw width
 * - cj: cheekbone width / jaw width
 * - jt: jaw taper index = (foreheadToJaw + cheekboneToJaw) / 2
 * - chin: lower-jaw-to-menton chin angle in degrees (lower = sharper/pointed, higher = broader/blunt)
 */
const SHAPE_CENTROIDS: Record<
  FaceShape,
  { lw: number; fj: number; cj: number; jt: number; chin: number }
> = {
  oval: { lw: 1.45, fj: 1.11, cj: 1.15, jt: 1.13, chin: 119 },
  round: { lw: 1.14, fj: 1.06, cj: 1.13, jt: 1.095, chin: 133 },
  square: { lw: 1.22, fj: 1.01, cj: 1.03, jt: 1.02, chin: 136 },
  oblong: { lw: 1.65, fj: 1.06, cj: 1.08, jt: 1.07, chin: 122 },
  heart: { lw: 1.39, fj: 1.23, cj: 1.24, jt: 1.235, chin: 100 },
  diamond: { lw: 1.44, fj: 1.02, cj: 1.28, jt: 1.15, chin: 104 },
};

/**
 * Standardized per-feature scale (sigma) and relative discriminative weights
 * for diagonal Gaussian distance-to-centroid scoring.
 */
const FEATURE_SIGMA = {
  lw: 0.085,
  fj: 0.072,
  cj: 0.075,
  jt: 0.072,
  chin: 7.5,
};

const FEATURE_WEIGHTS = {
  lw: 1.65,
  fj: 1.2,
  cj: 1.1,
  jt: 0.7,
  chin: 0.85,
};

const GAUSSIAN_TEMPERATURE = 1.65;

export const FACE_SHAPE_DISCLAIMER =
  "Face-shape estimation is computed from geometric facial landmark proportions using soft Gaussian probability scoring and is not a universal or absolute label. Hairlines, beards, and camera angle can affect measurements—you can adjust this estimate before generating recommendations.";

/**
 * Evaluates both hard rejection gates (unusable photo) and soft pre-scan warnings
 * (pose tilt > ±12°, framing distance too close/far, harsh lighting/shadows).
 */
export function validateFaceQuality(checks: FaceQualityChecks): {
  passed: boolean;
  reasons: string[];
  warnings: string[];
  captureQuality: CaptureQualitySummary;
} {
  const reasons: string[] = [];
  const warnings: string[] = [];

  if (checks.imageWidth < 256 || checks.imageHeight < 256) {
    reasons.push("Image resolution is too low (minimum 256×256 pixels required).");
  }
  if (checks.faceCount === 0) {
    reasons.push("No usable face detected. Please upload a clear, front-facing photograph.");
  } else if (checks.faceCount > 1) {
    reasons.push("Multiple faces detected. Please upload a photo containing only yourself.");
  }
  if (checks.faceCount === 1 && checks.faceBoxCoverage < 0.04) {
    reasons.push("Your face is too far from the camera. Please move closer or crop closer.");
  }

  const absYaw = Math.abs(checks.yawDeg);
  const absPitch = Math.abs(checks.pitchDeg);
  const absRoll = Math.abs(checks.rollDeg ?? 0);
  const maxPose = Math.max(absYaw, absPitch, absRoll);

  if (absYaw > 18 || absPitch > 18 || absRoll > 22) {
    reasons.push("Your head is tilted or turned too far. Please look straight toward the camera.");
  }

  if (checks.brightnessScore < 0.18) {
    reasons.push("Photo lighting is too dark. Please retake in brighter, even lighting.");
  } else if (checks.brightnessScore > 0.93) {
    reasons.push("Photo is overexposed. Please avoid harsh direct backlighting.");
  }

  if (typeof checks.sharpnessScore === "number" && checks.sharpnessScore < 18) {
    reasons.push("Photo appears blurry. Please hold the camera steady and retake in clear focus.");
  }

  // Soft pre-scan quality checks (warn & allow retry without blocking usable photos)
  const poseOk = maxPose <= 12;
  if (!poseOk && reasons.length === 0) {
    warnings.push(
      `Head pose exceeds ±12° (yaw ${checks.yawDeg.toFixed(0)}°, pitch ${checks.pitchDeg.toFixed(0)}°${
        typeof checks.rollDeg === "number" ? `, roll ${checks.rollDeg.toFixed(0)}°` : ""
      }). Look straight ahead with a level chin for best accuracy.`
    );
  }

  const tooClose = checks.faceCount === 1 && checks.faceBoxCoverage > 0.62;
  const slightlyFar = checks.faceCount === 1 && checks.faceBoxCoverage >= 0.04 && checks.faceBoxCoverage < 0.08;
  const framingOk = checks.faceCount === 1 && !tooClose && !slightlyFar && checks.faceBoxCoverage >= 0.04;
  if (tooClose) {
    warnings.push(
      "Face is very close to the lens (wide-angle distortion risk). Step back slightly to arm's length."
    );
  } else if (slightlyFar) {
    warnings.push("Face is slightly far from the camera. Move closer for sharper landmark precision.");
  }

  const contrastLow = typeof checks.contrastScore === "number" && checks.contrastScore < 0.075;
  const contrastHarsh = typeof checks.contrastScore === "number" && checks.contrastScore > 0.34;
  const brightnessMarginal = checks.brightnessScore < 0.28 || checks.brightnessScore > 0.84;
  const lightingOk = !brightnessMarginal && !contrastLow && !contrastHarsh && checks.brightnessScore >= 0.18 && checks.brightnessScore <= 0.93;
  if (!lightingOk && reasons.length === 0) {
    if (contrastHarsh) {
      warnings.push("Harsh lighting contrast or strong shadows detected across the face. Face an even light source.");
    } else if (checks.brightnessScore < 0.28 || contrastLow) {
      warnings.push("Dim or flat lighting detected. Brighter, even frontal light improves jawline accuracy.");
    } else {
      warnings.push("Bright backlighting or overexposure detected. Step away from direct light behind you.");
    }
  }

  if (typeof checks.sharpnessScore === "number" && checks.sharpnessScore >= 18 && checks.sharpnessScore < 32) {
    warnings.push("Slight motion softness detected. Hold steady for crisper facial measurements.");
  }

  // Compute compact 0..100 capture quality score
  let score = 100;
  if (reasons.length > 0) score -= 45;
  if (!poseOk) score -= Math.min(24, Math.round((maxPose - 12) * 3 + 8));
  if (!lightingOk) score -= 14;
  if (!framingOk) score -= 12;
  if (typeof checks.sharpnessScore === "number" && checks.sharpnessScore < 32) score -= 10;
  score = Math.max(10, Math.min(100, score));

  return {
    passed: reasons.length === 0,
    reasons,
    warnings,
    captureQuality: {
      score,
      warnings,
      lightingOk,
      poseOk,
      framingOk,
    },
  };
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

export interface MultiFrameSample {
  qualityChecks: FaceQualityChecks;
  ratios: FacialRatios;
  boundingBox: FaceBoundingBox;
  segmentationCoverage?: number;
}

/**
 * Averages MediaPipe landmark measurements across 5–8 live camera frames,
 * rejecting outlier frames with sudden head movement or smile/expression spikes.
 */
export function aggregateStableFrames(frames: MultiFrameSample[]): {
  averagedRatios: FacialRatios;
  averagedQualityChecks: FaceQualityChecks;
  representativeIndex: number;
  framesUsed: number;
  framesDiscarded: number;
} {
  if (frames.length === 0) {
    throw new Error("At least one frame is required for aggregation.");
  }
  if (frames.length === 1) {
    return {
      averagedRatios: frames[0].ratios,
      averagedQualityChecks: frames[0].qualityChecks,
      representativeIndex: 0,
      framesUsed: 1,
      framesDiscarded: 0,
    };
  }

  const singleFace = frames
    .map((frame, index) => ({ frame, index }))
    .filter((item) => item.frame.qualityChecks.faceCount === 1);

  const pool = singleFace.length > 0 ? singleFace : frames.map((frame, index) => ({ frame, index }));

  const medYaw = median(pool.map((p) => p.frame.qualityChecks.yawDeg));
  const medPitch = median(pool.map((p) => p.frame.qualityChecks.pitchDeg));
  const medRoll = median(pool.map((p) => p.frame.qualityChecks.rollDeg ?? 0));
  const medSmile = median(pool.map((p) => p.frame.qualityChecks.expressionSmileRatio ?? 0.38));
  const medLw = median(pool.map((p) => p.frame.ratios.lengthToWidth));

  // Filter out frames with sudden pose movement, smile spikes, or ratio glitches
  const inliers = pool.filter(({ frame }) => {
    const yawDiff = Math.abs(frame.qualityChecks.yawDeg - medYaw);
    const pitchDiff = Math.abs(frame.qualityChecks.pitchDeg - medPitch);
    const rollDiff = Math.abs((frame.qualityChecks.rollDeg ?? 0) - medRoll);
    const smileDiff = Math.abs((frame.qualityChecks.expressionSmileRatio ?? medSmile) - medSmile);
    const lwDiff = Math.abs(frame.ratios.lengthToWidth - medLw);
    return yawDiff <= 6 && pitchDiff <= 6 && rollDiff <= 6 && smileDiff <= 0.08 && lwDiff <= 0.14;
  });

  const active = inliers.length >= 2 ? inliers : pool;
  const n = active.length;
  const avg = (vals: number[]) => vals.reduce((a, b) => a + b, 0) / Math.max(1, vals.length);

  const lengthToWidth = Number(avg(active.map((a) => a.frame.ratios.lengthToWidth)).toFixed(3));
  const foreheadToJaw = Number(avg(active.map((a) => a.frame.ratios.foreheadToJaw)).toFixed(3));
  const cheekboneToJaw = Number(avg(active.map((a) => a.frame.ratios.cheekboneToJaw)).toFixed(3));
  const chinAngleDeg = Number(avg(active.map((a) => a.frame.ratios.chinAngleDeg)).toFixed(1));
  const jawTaper = Number(((foreheadToJaw + cheekboneToJaw) / 2).toFixed(3));
  const chinSharpness = Number(((150 - chinAngleDeg) / 50).toFixed(3));

  // Choose the most frontal & sharpest inlier frame as the visual portrait snapshot
  let best = active[0];
  let bestScore = -Infinity;
  for (const item of active) {
    const q = item.frame.qualityChecks;
    const posePenalty =
      Math.abs(q.yawDeg) + Math.abs(q.pitchDeg) + Math.abs(q.rollDeg ?? 0);
    const sharpBonus = Math.min(100, q.sharpnessScore ?? 50) * 0.25;
    const frameScore = sharpBonus - posePenalty;
    if (frameScore > bestScore) {
      bestScore = frameScore;
      best = item;
    }
  }

  const baseQ = best.frame.qualityChecks;
  const averagedQualityChecks: FaceQualityChecks = {
    faceCount: 1,
    yawDeg: Number(avg(active.map((a) => a.frame.qualityChecks.yawDeg)).toFixed(1)),
    pitchDeg: Number(avg(active.map((a) => a.frame.qualityChecks.pitchDeg)).toFixed(1)),
    rollDeg: Number(avg(active.map((a) => a.frame.qualityChecks.rollDeg ?? 0)).toFixed(1)),
    brightnessScore: Number(avg(active.map((a) => a.frame.qualityChecks.brightnessScore)).toFixed(3)),
    contrastScore:
      typeof baseQ.contrastScore === "number"
        ? Number(avg(active.map((a) => a.frame.qualityChecks.contrastScore ?? baseQ.contrastScore!)).toFixed(3))
        : undefined,
    sharpnessScore:
      typeof baseQ.sharpnessScore === "number"
        ? Number(avg(active.map((a) => a.frame.qualityChecks.sharpnessScore ?? baseQ.sharpnessScore!)).toFixed(1))
        : undefined,
    imageWidth: baseQ.imageWidth,
    imageHeight: baseQ.imageHeight,
    faceBoxCoverage: Number(avg(active.map((a) => a.frame.qualityChecks.faceBoxCoverage)).toFixed(4)),
    expressionSmileRatio: Number(avg(active.map((a) => a.frame.qualityChecks.expressionSmileRatio ?? medSmile)).toFixed(3)),
  };

  return {
    averagedRatios: {
      lengthToWidth,
      foreheadToJaw,
      cheekboneToJaw,
      chinAngleDeg,
      jawTaper,
      chinSharpness,
    },
    averagedQualityChecks,
    representativeIndex: best.index,
    framesUsed: n,
    framesDiscarded: frames.length - n,
  };
}

function normalizePercentagesTo100(scores: Record<FaceShape, number>): Record<FaceShape, number> {
  const shapes = Object.keys(scores) as FaceShape[];
  const raw = shapes.map((s) => ({
    shape: s,
    floor: Math.floor(scores[s] * 100),
    rem: scores[s] * 100 - Math.floor(scores[s] * 100),
  }));
  let total = raw.reduce((acc, item) => acc + item.floor, 0);
  raw.sort((a, b) => b.rem - a.rem);
  for (let i = 0; i < raw.length && total < 100; i++) {
    raw[i].floor += 1;
    total += 1;
  }
  const out = {} as Record<FaceShape, number>;
  for (const item of raw) {
    out[item.shape] = item.floor;
  }
  return out;
}

/**
 * Soft-probability face-shape classifier using standardized Gaussian distance-to-centroid
 * scoring across 5 facial proportions (lengthToWidth, foreheadToJaw, cheekboneToJaw,
 * jawTaper, and chinSharpness/chinAngleDeg).
 */
export function estimateFaceShape(
  ratios: FacialRatios,
  quality: Pick<FaceQualityChecks, "yawDeg" | "pitchDeg" | "brightnessScore"> & {
    rollDeg?: number;
    contrastScore?: number;
    sharpnessScore?: number;
    faceBoxCoverage?: number;
    imageWidth?: number;
    imageHeight?: number;
    faceCount?: number;
  }
): FaceShapeEstimationResult {
  const shapes = Object.keys(SHAPE_CENTROIDS) as FaceShape[];
  const jawTaper = ratios.jawTaper ?? (ratios.foreheadToJaw + ratios.cheekboneToJaw) / 2;

  const squaredZDistances: Record<FaceShape, number> = {
    oval: 0,
    round: 0,
    square: 0,
    oblong: 0,
    heart: 0,
    diamond: 0,
  };
  const logits: Record<FaceShape, number> = {
    oval: 0,
    round: 0,
    square: 0,
    oblong: 0,
    heart: 0,
    diamond: 0,
  };

  for (const shape of shapes) {
    const c = SHAPE_CENTROIDS[shape];
    const zLw = (ratios.lengthToWidth - c.lw) / FEATURE_SIGMA.lw;
    const zFj = (ratios.foreheadToJaw - c.fj) / FEATURE_SIGMA.fj;
    const zCj = (ratios.cheekboneToJaw - c.cj) / FEATURE_SIGMA.cj;
    const zJt = (jawTaper - c.jt) / FEATURE_SIGMA.jt;
    const zChin = (ratios.chinAngleDeg - c.chin) / FEATURE_SIGMA.chin;

    const d2 =
      FEATURE_WEIGHTS.lw * zLw * zLw +
      FEATURE_WEIGHTS.fj * zFj * zFj +
      FEATURE_WEIGHTS.cj * zCj * zCj +
      FEATURE_WEIGHTS.jt * zJt * zJt +
      FEATURE_WEIGHTS.chin * zChin * zChin;

    squaredZDistances[shape] = d2;
    logits[shape] = -d2 / (2 * GAUSSIAN_TEMPERATURE);
  }

  const maxLogit = Math.max(...Object.values(logits));
  let sumExp = 0;
  const exps: Record<FaceShape, number> = { ...logits };
  for (const shape of shapes) {
    exps[shape] = Math.exp(logits[shape] - maxLogit);
    sumExp += exps[shape];
  }

  const scores: Record<FaceShape, number> = { ...logits };
  for (const shape of shapes) {
    scores[shape] = Number((exps[shape] / sumExp).toFixed(4));
  }

  const probabilitiesPct = normalizePercentagesTo100(scores);
  const ranked = [...shapes].sort((a, b) => scores[b] - scores[a]);
  const top1 = ranked[0];
  const top2 = ranked[1];
  const confidencePct = probabilitiesPct[top1];
  const secondaryConfidencePct = probabilitiesPct[top2];

  const minD2 = squaredZDistances[top1];
  const margin = scores[top1] - scores[top2];
  const closeness = Math.exp(-minD2 / 14);

  // Heuristic analysis-quality score (0.00–1.00) factoring posterior separation + capture quality
  let confidence = 0.28 + 0.34 * closeness + 0.32 * Math.min(1, scores[top1] * 1.15);

  const maxTilt = Math.max(
    Math.abs(quality.yawDeg),
    Math.abs(quality.pitchDeg),
    Math.abs(quality.rollDeg ?? 0)
  );
  if (maxTilt > 12) {
    confidence -= (maxTilt - 12) * 0.022;
  } else if (maxTilt > 8) {
    confidence -= (maxTilt - 8) * 0.008;
  }
  if (quality.brightnessScore < 0.26 || quality.brightnessScore > 0.85) {
    confidence -= 0.06;
  }
  if (typeof quality.sharpnessScore === "number" && quality.sharpnessScore < 32) {
    confidence -= 0.08;
  }

  confidence = Number(Math.min(0.95, Math.max(0.2, confidence)).toFixed(2));

  // Only label "inconclusive" when genuinely indistinguishable or severely degraded quality
  const isInconclusive = confidence < 0.42 || (confidencePct < 36 && margin < 0.04);

  const qualityEval = validateFaceQuality({
    faceCount: quality.faceCount ?? 1,
    yawDeg: quality.yawDeg,
    pitchDeg: quality.pitchDeg,
    rollDeg: quality.rollDeg,
    brightnessScore: quality.brightnessScore,
    contrastScore: quality.contrastScore,
    sharpnessScore: quality.sharpnessScore,
    imageWidth: quality.imageWidth ?? 800,
    imageHeight: quality.imageHeight ?? 800,
    faceBoxCoverage: quality.faceBoxCoverage ?? 0.22,
  });

  const analysisQualityFactors: AnalysisQualityFactors = {
    faceVisibility:
      typeof quality.faceBoxCoverage === "number"
        ? quality.faceBoxCoverage >= 0.1 && quality.faceBoxCoverage <= 0.62
          ? "good"
          : quality.faceBoxCoverage >= 0.06
          ? "fair"
          : "poor"
        : "good",
    headPose: maxTilt <= 8 ? "good" : maxTilt <= 12 ? "fair" : "poor",
    lighting: qualityEval.captureQuality.lightingOk
      ? "good"
      : quality.brightnessScore >= 0.18 && quality.brightnessScore <= 0.92
      ? "fair"
      : "poor",
    sharpness:
      typeof quality.sharpnessScore !== "number"
        ? "not_measured"
        : quality.sharpnessScore >= 60
        ? "good"
        : quality.sharpnessScore >= 30
        ? "fair"
        : "poor",
    proportionReliability: confidencePct >= 72 ? "good" : confidencePct >= 50 ? "fair" : "low",
  };

  const shapeTitle = (s: FaceShape) => s.charAt(0).toUpperCase() + s.slice(1);
  const reasoning = isInconclusive
    ? `Measured ratios sit closely between ${shapeTitle(top1)} (${confidencePct}%) and ${shapeTitle(top2)} (${secondaryConfidencePct}%). Please confirm the shape that best reflects your profile.`
    : confidencePct < 72
    ? `${shapeTitle(top1)} Face (${confidencePct}% confidence · Secondary: ${shapeTitle(top2)} ${secondaryConfidencePct}%) based on length/width ${ratios.lengthToWidth.toFixed(2)}, forehead/jaw ${ratios.foreheadToJaw.toFixed(2)}, cheekbone/jaw ${ratios.cheekboneToJaw.toFixed(2)}, and chin angle ${ratios.chinAngleDeg.toFixed(0)}°.`
    : `${shapeTitle(top1)} Face (${confidencePct}% confidence · Secondary: ${shapeTitle(top2)} ${secondaryConfidencePct}%) from length/width ${ratios.lengthToWidth.toFixed(2)}, forehead/jaw ${ratios.foreheadToJaw.toFixed(2)}, cheekbone/jaw ${ratios.cheekboneToJaw.toFixed(2)}, and chin angle ${ratios.chinAngleDeg.toFixed(0)}°.`;

  return {
    estimatedFaceShape: isInconclusive ? "inconclusive" : top1,
    primaryShape: top1,
    secondaryFaceShape: top2,
    confidencePct,
    secondaryConfidencePct,
    probabilitiesPct,
    confidence,
    analysisQuality: confidence,
    analysisQualityFactors,
    captureQuality: qualityEval.captureQuality,
    isInconclusive,
    needsUserConfirmation: isInconclusive || confidencePct < 72 || confidence < 0.6,
    reasoning,
    disclaimer: FACE_SHAPE_DISCLAIMER,
    scores,
  };
}
