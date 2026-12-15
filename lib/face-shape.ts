export type FaceShape = "oval" | "round" | "square" | "oblong" | "heart" | "diamond";
export type EstimatedFaceShapeResult = FaceShape | "inconclusive";

export interface FaceQualityChecks {
  faceCount: number;
  yawDeg: number;
  pitchDeg: number;
  brightnessScore: number; // 0..1
  sharpnessScore?: number; // Laplacian variance heuristic (>= 25 is reasonably sharp)
  imageWidth: number;
  imageHeight: number;
  faceBoxCoverage: number; // face bbox area / image area
}

export interface FacialRatios {
  lengthToWidth: number; // vertical face height / cheekbone width
  foreheadToJaw: number; // forehead width / jaw width
  cheekboneToJaw: number; // cheekbone width / jaw width
  chinAngleDeg: number; // lower-jaw to chin angle (degrees)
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
  secondaryFaceShape: FaceShape;
  /** Heuristic analysis-quality score (0.00–1.00), NOT a statistically calibrated probability */
  confidence: number;
  analysisQuality: number;
  analysisQualityFactors: AnalysisQualityFactors;
  isInconclusive: boolean;
  needsUserConfirmation: boolean;
  reasoning: string;
  disclaimer: string;
  scores: Record<FaceShape, number>;
}

/**
 * Calibrated geometric reference centroids for 6 face shapes.
 * Note: Landmark ratios provide a reproducible geometric estimate, NOT a universal
 * ground-truth label — hairlines, beards, camera lens distortion, and pose affect ratios.
 */
const SHAPE_PROFILES: Record<
  FaceShape,
  { lw: number; fj: number; cj: number; chin: number }
> = {
  oval: { lw: 1.42, fj: 1.12, cj: 1.18, chin: 118 },
  round: { lw: 1.15, fj: 1.05, cj: 1.12, chin: 132 },
  square: { lw: 1.22, fj: 1.02, cj: 1.04, chin: 136 },
  oblong: { lw: 1.62, fj: 1.06, cj: 1.08, chin: 122 },
  heart: { lw: 1.38, fj: 1.28, cj: 1.24, chin: 100 },
  diamond: { lw: 1.44, fj: 1.04, cj: 1.28, chin: 104 },
};

const WEIGHTS = { lw: 3.2, fj: 2.2, cj: 2.2, chin: 0.03 };

export const FACE_SHAPE_DISCLAIMER =
  "Face-shape estimation is computed from geometric facial landmark proportions and is not a universal or absolute label. Hairlines, beards, and camera angle can affect measurements—you can adjust this estimate before generating recommendations.";

export function validateFaceQuality(checks: FaceQualityChecks): {
  passed: boolean;
  reasons: string[];
} {
  const reasons: string[] = [];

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
  if (Math.abs(checks.yawDeg) > 18 || Math.abs(checks.pitchDeg) > 18) {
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

  return { passed: reasons.length === 0, reasons };
}

export function estimateFaceShape(
  ratios: FacialRatios,
  quality: Pick<FaceQualityChecks, "yawDeg" | "pitchDeg" | "brightnessScore"> & {
    sharpnessScore?: number;
    faceBoxCoverage?: number;
  }
): FaceShapeEstimationResult {
  const shapes = Object.keys(SHAPE_PROFILES) as FaceShape[];
  const rawDistances: Record<FaceShape, number> = {
    oval: 0,
    round: 0,
    square: 0,
    oblong: 0,
    heart: 0,
    diamond: 0,
  };
  const rawNegativeDistances: Record<FaceShape, number> = {
    oval: 0,
    round: 0,
    square: 0,
    oblong: 0,
    heart: 0,
    diamond: 0,
  };

  for (const shape of shapes) {
    const p = SHAPE_PROFILES[shape];
    const dist =
      WEIGHTS.lw * Math.pow(ratios.lengthToWidth - p.lw, 2) +
      WEIGHTS.fj * Math.pow(ratios.foreheadToJaw - p.fj, 2) +
      WEIGHTS.cj * Math.pow(ratios.cheekboneToJaw - p.cj, 2) +
      WEIGHTS.chin * Math.pow(ratios.chinAngleDeg - p.chin, 2);
    rawDistances[shape] = dist;
    rawNegativeDistances[shape] = -dist * 2.0;
  }

  const maxLogit = Math.max(...Object.values(rawNegativeDistances));
  let sumExp = 0;
  const exps: Record<FaceShape, number> = { ...rawNegativeDistances };
  for (const shape of shapes) {
    exps[shape] = Math.exp(rawNegativeDistances[shape] - maxLogit);
    sumExp += exps[shape];
  }

  const scores: Record<FaceShape, number> = { ...rawNegativeDistances };
  for (const shape of shapes) {
    scores[shape] = Number((exps[shape] / sumExp).toFixed(4));
  }

  const ranked = [...shapes].sort((a, b) => scores[b] - scores[a]);
  const top1 = ranked[0];
  const top2 = ranked[1];

  // Heuristic analysis-quality score (0.00–1.00), NOT a statistically calibrated probability.
  // Penalizes both large distance from the nearest centroid AND small separation from top-2
  // so borderline/ambiguous cases (e.g. heavy-beard jaw noise, bangs) cannot receive inflated scores.
  const minDist = rawDistances[top1];
  const secondDist = rawDistances[top2];
  const relativeSeparation = (secondDist - minDist) / Math.max(secondDist, 0.25);
  const closenessScore = Math.exp(-minDist * 1.15); // 1.0 at exact centroid, drops smoothly with distance
  const margin = scores[top1] - scores[top2];

  let confidence = 0.25 + 0.42 * closenessScore + 0.28 * Math.min(1, relativeSeparation);

  const maxTilt = Math.max(Math.abs(quality.yawDeg), Math.abs(quality.pitchDeg));
  if (maxTilt > 10) {
    confidence -= (maxTilt - 10) * 0.018;
  }
  if (quality.brightnessScore < 0.28 || quality.brightnessScore > 0.85) {
    confidence -= 0.07;
  }
  if (typeof quality.sharpnessScore === "number" && quality.sharpnessScore < 35) {
    confidence -= 0.08;
  }

  confidence = Number(Math.min(0.9, Math.max(0.2, confidence)).toFixed(2));
  const isInconclusive = confidence < 0.48 || margin < 0.06 || relativeSeparation < 0.12;

  const analysisQualityFactors: AnalysisQualityFactors = {
    faceVisibility:
      typeof quality.faceBoxCoverage === "number"
        ? quality.faceBoxCoverage >= 0.12
          ? "good"
          : quality.faceBoxCoverage >= 0.06
          ? "fair"
          : "poor"
        : "good",
    headPose: maxTilt <= 8 ? "good" : maxTilt <= 14 ? "fair" : "poor",
    lighting:
      quality.brightnessScore >= 0.3 && quality.brightnessScore <= 0.82
        ? "good"
        : quality.brightnessScore >= 0.2 && quality.brightnessScore <= 0.9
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
    proportionReliability: margin >= 0.14 ? "good" : margin >= 0.06 ? "fair" : "low",
  };

  const reasoning = isInconclusive
    ? `Measured facial ratios (length/width ${ratios.lengthToWidth.toFixed(2)}, forehead/jaw ${ratios.foreheadToJaw.toFixed(2)}, cheekbone/jaw ${ratios.cheekboneToJaw.toFixed(2)}, chin angle ${ratios.chinAngleDeg.toFixed(0)}°) sit closely between ${top1} and ${top2}. Please select the shape that best matches you.`
    : `Estimated ${top1} (secondary: ${top2}) based on length-to-width ratio ${ratios.lengthToWidth.toFixed(2)}, forehead-to-jaw ${ratios.foreheadToJaw.toFixed(2)}, cheekbone-to-jaw ${ratios.cheekboneToJaw.toFixed(2)}, and chin angle ${ratios.chinAngleDeg.toFixed(0)}°.`;

  return {
    estimatedFaceShape: isInconclusive ? "inconclusive" : top1,
    secondaryFaceShape: top2,
    confidence,
    analysisQuality: confidence,
    analysisQualityFactors,
    isInconclusive,
    needsUserConfirmation: isInconclusive || confidence < 0.6,
    reasoning,
    disclaimer: FACE_SHAPE_DISCLAIMER,
    scores,
  };
}
