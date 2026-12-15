/**
 * Builds an honest, transparent hair/beard profile record without fabricating traits:
 * - MediaPipe hair segmentation (`segmentationCoverage`) is recorded strictly as a
 *   computer-vision region observation (`cvObservations`), NOT used to infer short/medium/long hair.
 * - Unknown hair texture, length, and density remain `"unknown"` (never defaulted to "wavy"/"medium").
 * - Beard presence is NEVER inferred from grooming preferences; it remains `"unknown"` until
 *   explicitly confirmed by the user.
 */
export function buildHonestHairProfile(input: {
  segmentationCoverage: number;
  userPrefs?: {
    hairTexture?: string | null;
    preferredLength?: string | null;
    hairDensity?: string | null;
    beardPreference?: string | null;
  } | null;
}) {
  const coverage = Math.max(0, Math.min(1, Number(input.segmentationCoverage) || 0));
  const hairRegionDetected = coverage > 0.01;

  const prefTexture =
    input.userPrefs?.hairTexture &&
    ["straight", "wavy", "curly", "coily"].includes(input.userPrefs.hairTexture)
      ? (input.userPrefs.hairTexture as "straight" | "wavy" | "curly" | "coily")
      : "unknown";

  const prefDensity =
    input.userPrefs?.hairDensity &&
    ["thin", "medium", "thick"].includes(input.userPrefs.hairDensity)
      ? (input.userPrefs.hairDensity as "thin" | "medium" | "thick")
      : "unknown";

  const prefLength =
    input.userPrefs?.preferredLength &&
    ["short", "medium", "long"].includes(input.userPrefs.preferredLength)
      ? (input.userPrefs.preferredLength as "short" | "medium" | "long")
      : "unknown";

  return {
    segmentationCoverage: coverage,
    cvObservations: {
      hairMaskCoverageRatio: coverage,
      hairRegionDetected,
      beardDetectedByVision: false as const,
      note: hairRegionDetected
        ? "MediaPipe hair segmentation detected a visible hair region. Mask area alone does not reliably measure hair length, texture, or density."
        : "Hair mask coverage was not detected or unavailable. Please enter your hair characteristics manually.",
    },
    userProvidedPreferences: {
      hairTexture: prefTexture,
      preferredLength:
        (input.userPrefs?.preferredLength as "short" | "medium" | "long" | "open" | "unknown") ||
        "unknown",
      hairDensity: prefDensity,
      beardPreference: input.userPrefs?.beardPreference || "open",
    },
    aiEstimates: {
      hairTexture: prefTexture,
      hairLength: prefLength,
      hairDensity: prefDensity,
      currentColor: "unknown",
      beardPresence: "unknown" as const,
      beardLength: "unknown" as const,
      beardCoverage: "unknown" as const,
      confidence: 0,
      uncertaintyNote:
        "Hair length, texture, density, and beard presence are NOT inferred from hair-mask coverage or preferences. Please confirm these traits below.",
    },
    needsUserConfirmation: true,
    modelVersion: hairRegionDetected
      ? "mediapipe-hair-segmenter-region-only-v1.1"
      : "user-confirmation-required-v1.1",
  };
}
