import { z } from "zod";

export const GroomingCategoryEnum = z.enum(["men_hair_beard", "women_hair"]);
export const StyleCategoryEnum = z.enum(["men_hair", "women_hair", "beard"]);
export const MaintenanceLevelEnum = z.enum(["low", "medium", "high"]);
export const StyleVibeEnum = z.enum(["classic", "modern", "casual", "bold", "professional"]);
export const BeardPreferenceEnum = z.enum(["none", "stubble", "short", "medium", "full", "open"]);
export const FaceShapeEnum = z.enum(["oval", "round", "square", "oblong", "heart", "diamond"]);
export const HairTextureEnum = z.enum(["straight", "wavy", "curly", "coily"]);
export const HairLengthEnum = z.enum(["short", "medium", "long"]);
export const HairDensityEnum = z.enum(["thin", "medium", "thick"]);

export const RegisterSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().email("Please enter a valid email address").toLowerCase(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(100, "Password is too long"),
  groomingCategory: GroomingCategoryEnum.default("men_hair_beard"),
});

export const LoginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address").toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

export const UpdateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  photoConsentAccepted: z.boolean().optional(),
  preferences: z
    .object({
      groomingCategory: GroomingCategoryEnum.optional(),
      genderFocus: z.enum(["mens", "womens", "all"]).optional(),
      preferredLength: z.enum(["short", "medium", "long", "open"]).optional(),
      hairTexture: z.enum(["straight", "wavy", "curly", "coily", "unknown"]).optional(),
      hairDensity: z.enum(["thin", "medium", "thick", "unknown"]).optional(),
      maintenanceLevel: MaintenanceLevelEnum.optional(),
      styleVibe: StyleVibeEnum.optional(),
      beardPreference: BeardPreferenceEnum.optional(),
      desiredOutcome: z.string().trim().max(200).optional(),
      onboardingCompleted: z.boolean().optional(),
      preferredLanguage: z.string().trim().min(2).max(10).optional(),
    })
    .optional(),
});

export const ContactSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().email("Please enter a valid email address").toLowerCase(),
  subject: z.string().trim().min(3, "Subject must be at least 3 characters").max(120),
  message: z.string().trim().min(10, "Message must be at least 10 characters").max(2000),
});

export const ConsentSchema = z.object({
  sessionId: z.string().optional(),
  processForAnalysis: z.boolean(),
  storeImageForHistory: z.boolean().default(false),
  externalGenerativePreview: z.boolean().default(false),
  academicEvaluationUse: z.boolean().default(false),
});

export const BarberBlueprintSchema = z.object({
  clipperGuardProgression: z.string().trim().min(2).max(300),
  topScissorTechnique: z.string().trim().min(2).max(300),
  hairlineAndNape: z.string().trim().min(2).max(300),
  beardAndMustacheTrim: z.string().trim().min(2).max(300),
  readThisToBarber: z.string().trim().min(5).max(600),
});

export const BarberCardSchema = z.object({
  sessionId: z.string().optional(),
  hairstyleId: z.string().optional(),
  beardStyleId: z.string().optional(),
  tryOnJobId: z.string().optional(),
  tryOnPreviewUrl: z.string().max(260000).optional(),
  title: z.string().trim().min(2).max(120).optional(),
  hairstyleName: z.string().trim().min(2).max(100),
  beardStyleName: z.string().trim().max(100).optional(),
  mustacheStyleName: z.string().trim().max(80).optional(),
  faceShapeEstimate: z.string().trim().max(40).optional(),
  hairCharacteristics: z.string().trim().max(240).optional(),
  preferredLength: z.string().trim().max(40).optional(),
  maintenancePreference: z.string().trim().max(40).optional(),
  topStyle: z.string().trim().min(2).max(200),
  topLength: z.string().trim().min(1).max(120),
  sideStyle: z.string().trim().min(2).max(200),
  fadeType: z.string().trim().min(1).max(120),
  backStyle: z.string().trim().min(2).max(200),
  beardDetails: z.string().trim().max(300).optional(),
  stylingInstructions: z.string().trim().min(5).max(800),
  barberNotes: z.string().trim().max(400).optional(),
  hairColorTone: z.string().trim().max(140).optional(),
  barberBlueprint: BarberBlueprintSchema.optional(),
  referenceImageUrl: z.string().trim().max(500).optional(),
});

export const BarberCardUpdateSchema = z
  .object({
    title: z.string().trim().min(2).max(120).optional(),
    hairstyleName: z.string().trim().min(2).max(100).optional(),
    beardStyleName: z.string().trim().max(100).optional(),
    maintenanceLevel: z.string().trim().max(40).optional(),
    topStyle: z.string().trim().min(2).max(200).optional(),
    topLength: z.string().trim().min(1).max(120).optional(),
    sideStyle: z.string().trim().min(2).max(200).optional(),
    fadeType: z.string().trim().min(1).max(120).optional(),
    backStyle: z.string().trim().min(2).max(200).optional(),
    beardDetails: z.string().trim().max(300).optional(),
    stylingInstructions: z.string().trim().min(5).max(800).optional(),
    barberNotes: z.string().trim().max(500).optional(),
    hairColorTone: z.string().trim().max(140).optional(),
    barberBlueprint: BarberBlueprintSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one Barber Card field must be provided to update.",
  });

export const SessionFeedbackSchema = z.object({
  targetType: z.enum(["face_analysis", "hair_analysis", "recommendation", "tryon"]).default("recommendation"),
  wasAccurate: z.boolean(),
  comment: z.string().trim().max(500).optional(),
});

export const AdminStyleSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens only"),
  name: z.string().trim().min(2).max(100),
  category: StyleCategoryEnum,
  description: z.string().trim().min(10).max(500),
  referenceImageUrl: z.string().trim().min(1).max(500),
  suitableFaceShapes: z.array(FaceShapeEnum).min(1),
  suitableTextures: z.array(HairTextureEnum).min(1),
  suitableLengths: z.array(HairLengthEnum).min(1),
  suitableDensities: z.array(HairDensityEnum).min(1),
  maintenanceLevel: MaintenanceLevelEnum,
  stylingDifficulty: z.enum(["easy", "moderate", "advanced"]).default("moderate"),
  groomingFrequency: z.string().trim().max(120).optional(),
  potentialLimitations: z.string().trim().max(300).optional(),
  styleVibes: z.array(StyleVibeEnum).min(1),
  pairedBeardSlugs: z.array(z.string().trim()).default([]),
  inpaintingPromptHint: z.string().trim().min(5).max(300),
  barberSpec: z.object({
    topStyle: z.string().trim().min(2).max(200),
    topLength: z.string().trim().min(1).max(120),
    sideStyle: z.string().trim().min(2).max(200),
    fadeType: z.string().trim().min(1).max(120),
    backStyle: z.string().trim().min(2).max(200),
    beardDetails: z.string().trim().max(300).optional(),
    stylingInstructions: z.string().trim().min(5).max(800),
  }),
});

export const SaveStyleSchema = z.object({
  styleId: z.string().min(1, "styleId is required"),
  sessionId: z.string().optional(),
  notes: z.string().trim().max(300, "Notes must be under 300 characters").optional(),
});

export const FeedbackSchema = z.object({
  sessionId: z.string().min(1, "sessionId is required"),
  targetType: z.enum(["face_analysis", "hair_analysis", "recommendation", "tryon"]),
  wasAccurate: z.boolean(),
  comment: z.string().trim().max(500, "Comment must be under 500 characters").optional(),
});

export const UpdateAnalysisCorrectionSchema = z.object({
  confirmedFaceShape: FaceShapeEnum.optional(),
  confirmedHair: z
    .object({
      hairTexture: z.enum(["straight", "wavy", "curly", "coily", "unknown"]).optional(),
      hairLength: z.enum(["short", "medium", "long", "unknown"]).optional(),
      hairDensity: z.enum(["thin", "medium", "thick", "unknown"]).optional(),
      beardPresence: z.union([z.boolean(), z.literal("unknown")]).optional(),
      beardLength: z.enum(["none", "stubble", "short", "medium", "full", "unknown"]).optional(),
    })
    .optional(),
});

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB (safely below Vercel Hobby 4.5 MB body cap)
export const MIN_IMAGE_DIMENSION = 256;

export const FaceAnalysisRequestSchema = z.object({
  sessionId: z.string().min(1, "sessionId is required"),
  boundingBox: z
    .object({
      x: z.number().min(0).max(1),
      y: z.number().min(0).max(1),
      width: z.number().min(0.01).max(1),
      height: z.number().min(0.01).max(1),
    })
    .optional(),
  qualityChecks: z.object({
    faceCount: z.number().int().min(0).max(10),
    yawDeg: z.number().min(-90).max(90),
    pitchDeg: z.number().min(-90).max(90),
    rollDeg: z.number().min(-90).max(90).optional(),
    brightnessScore: z.number().min(0).max(1),
    contrastScore: z.number().min(0).max(1).optional(),
    sharpnessScore: z.number().min(0).max(10000).optional(),
    imageWidth: z.number().int().min(1),
    imageHeight: z.number().int().min(1),
    faceBoxCoverage: z.number().min(0).max(1),
    expressionSmileRatio: z.number().min(0).max(2).optional(),
  }),
  framesAveraged: z.number().int().min(1).max(20).optional(),
  ratios: z.object({
    lengthToWidth: z.number().min(0.7).max(2.5),
    foreheadToJaw: z.number().min(0.6).max(2.0),
    cheekboneToJaw: z.number().min(0.6).max(2.0),
    chinAngleDeg: z.number().min(60).max(175),
    jawTaper: z.number().min(0.6).max(2.0).optional(),
    chinSharpness: z.number().min(-1).max(2).optional(),
  }),
});

export const HairAnalysisRequestSchema = z.object({
  sessionId: z.string().min(1, "sessionId is required"),
  segmentationCoverage: z.number().min(0).max(1).default(0),
});

export const HairBeardAIOutputSchema = z.object({
  hairTexture: HairTextureEnum,
  hairLength: HairLengthEnum,
  hairDensity: HairDensityEnum,
  currentColor: z.string().trim().min(2).max(40),
  beardPresence: z.boolean(),
  beardLength: z.enum(["none", "stubble", "short", "medium", "full"]),
  beardCoverage: z.enum(["none", "patchy", "moderate", "full"]).default("none"),
  confidence: z.number().min(0).max(1),
  uncertaintyNote: z.string().trim().max(240).optional(),
});

export type HairBeardAIOutput = z.infer<typeof HairBeardAIOutputSchema>;

/**
 * Verifies image magic bytes so renamed non-image files (e.g. .pdf/.svg/.exe) are rejected.
 */
export function hasValidImageMagicBytes(buffer: Buffer): boolean {
  if (buffer.length < 12) return false;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return true;
  // PNG: 89 50 4E 47
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
    return true;
  }
  // WebP: RIFF....WEBP
  const riff = buffer.subarray(0, 4).toString("ascii");
  const webp = buffer.subarray(8, 12).toString("ascii");
  if (riff === "RIFF" && webp === "WEBP") return true;
  return false;
}

/**
 * Reads image width & height directly from PNG, JPEG, or WebP headers without native dependencies.
 * Returns null if the buffer is corrupted or truncated.
 */
export function getImageDimensionsFromBuffer(
  buffer: Buffer
): { width: number; height: number } | null {
  try {
    if (buffer.length < 24) return null;

    // PNG: width at bytes 16..19, height at 20..23 (big-endian)
    if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
      const width = buffer.readUInt32BE(16);
      const height = buffer.readUInt32BE(20);
      return width > 0 && height > 0 ? { width, height } : null;
    }

    // JPEG: scan SOF0/SOF1/SOF2 markers (FF C0, FF C1, FF C2)
    if (buffer[0] === 0xff && buffer[1] === 0xd8) {
      let offset = 2;
      while (offset + 9 < buffer.length) {
        if (buffer[offset] !== 0xff) break;
        const marker = buffer[offset + 1];
        if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
          const height = buffer.readUInt16BE(offset + 5);
          const width = buffer.readUInt16BE(offset + 7);
          return width > 0 && height > 0 ? { width, height } : null;
        }
        if (marker === 0xd9 || marker === 0xda) break;
        const segLen = buffer.readUInt16BE(offset + 2);
        if (segLen < 2) break;
        offset += 2 + segLen;
      }
      return null;
    }

    // WebP: VP8X / VP8L / VP8
    if (
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    ) {
      const chunk = buffer.subarray(12, 16).toString("ascii");
      if (chunk === "VP8X" && buffer.length >= 30) {
        const width = 1 + buffer.readUIntLE(24, 3);
        const height = 1 + buffer.readUIntLE(27, 3);
        return { width, height };
      }
      if (chunk === "VP8 " && buffer.length >= 30) {
        const width = buffer.readUInt16LE(26) & 0x3fff;
        const height = buffer.readUInt16LE(28) & 0x3fff;
        return width > 0 && height > 0 ? { width, height } : null;
      }
      if (chunk === "VP8L" && buffer.length >= 25) {
        const bits = buffer.readUInt32LE(21);
        const width = (bits & 0x3fff) + 1;
        const height = ((bits >> 14) & 0x3fff) + 1;
        return { width, height };
      }
    }

    return null;
  } catch {
    return null;
  }
}

export const MAX_BASE64_IMAGE_CHARS = Math.ceil((MAX_UPLOAD_BYTES * 4) / 3) + 256;

export function decodeAndValidateBase64Image(
  dataUrlOrBase64: string
): { ok: true; buffer: Buffer; width: number; height: number } | { ok: false; error: string } {
  if (!dataUrlOrBase64 || dataUrlOrBase64.length > MAX_BASE64_IMAGE_CHARS) {
    return { ok: false, error: "Encoded image payload exceeds maximum allowed size." };
  }
  const cleaned = dataUrlOrBase64.includes(",")
    ? dataUrlOrBase64.split(",")[1]
    : dataUrlOrBase64;
  if (!/^[A-Za-z0-9+/=\s]+$/.test(cleaned)) {
    return { ok: false, error: "Image payload is not valid base64." };
  }
  const buffer = Buffer.from(cleaned, "base64");
  if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
    return { ok: false, error: "Decoded image size is invalid or exceeds 4 MB." };
  }
  if (!hasValidImageMagicBytes(buffer)) {
    return { ok: false, error: "Decoded payload is not a valid JPG, PNG, or WebP image." };
  }
  const dims = getImageDimensionsFromBuffer(buffer);
  if (!dims || dims.width < 64 || dims.height < 64) {
    return { ok: false, error: "Decoded image header is corrupted or dimensions are too small." };
  }
  return { ok: true, buffer, width: dims.width, height: dims.height };
}

export const TryOnGenerateSchema = z
  .object({
    analysisId: z.string().min(1, "analysisId is required"),
    hairstyleId: z.string().trim().min(1).optional(),
    celebritySlug: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9-]+$/, "Invalid celebritySlug format")
      .max(80)
      .optional(),
    beardId: z.string().trim().max(80).optional(),
    mustacheStyle: z.string().trim().max(80).optional(),
    selectionMode: z.enum(["auto", "manual"]).optional(),
    lookSlot: z.enum(["A", "B"]).optional(),
    targetColorName: z.string().trim().max(80).optional(),
    customNotes: z.string().trim().max(240).optional(),
    resizedImageBase64: z.string().max(MAX_BASE64_IMAGE_CHARS).optional(),
    width: z.number().int().min(128).max(1024).optional(),
    height: z.number().int().min(128).max(1024).optional(),
  })
  .refine((d) => Boolean(d.hairstyleId || d.celebritySlug), {
    message: "Either hairstyleId or celebritySlug is required",
    path: ["hairstyleId"],
  });

export const SaveLookbookSchema = z
  .object({
    analysisId: z.string().min(1, "analysisId is required"),
    hairstyleId: z.string().trim().min(1).optional(),
    beardId: z.string().trim().max(80).optional(),
    mustacheStyle: z.string().trim().max(80).optional(),
    selectionMode: z.enum(["auto", "manual"]).optional(),
    tryOnJobId: z.string().trim().optional(),
    provider: z
      .enum([
        "mediapipe-mask-recolor",
        "mediapipe-on-device-composite",
        "cloudflare-flux2-klein-4b",
        "replicate-instantid",
        "fal-flux-dev",
      ])
      .default("mediapipe-on-device-composite"),
    modelUsed: z.string().trim().min(2).max(120).default("mediapipe-hair-segmenter"),
    prompt: z.string().trim().max(1500).optional(),
    customNotes: z.string().trim().max(240).optional(),
    targetColorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
    intensity: z.number().min(0.1).max(1).optional(),
    renderedImageBase64: z.string().max(260000).optional(),
  })
  .refine((d) => Boolean(d.hairstyleId || d.tryOnJobId), {
    message: "Either hairstyleId or tryOnJobId is required",
    path: ["hairstyleId"],
  });

export const AssistantMessageSchema = z.object({
  threadId: z.string().trim().optional(),
  sessionId: z.string().trim().optional(),
  message: z
    .string()
    .trim()
    .min(1, "Please enter a question or grooming goal.")
    .max(800, "Message must be 800 characters or fewer."),
});

export const RoutineActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("add_step"),
    title: z.string().trim().min(2).max(140),
    frequency: z.enum(["daily", "weekly"]).default("daily"),
    productUsed: z.string().trim().max(80).optional(),
  }),
  z.object({
    action: z.literal("toggle_step"),
    stepId: z.string().trim().min(1).max(64),
    completedToday: z.boolean(),
  }),
  z.object({
    action: z.literal("update_step"),
    stepId: z.string().trim().min(1).max(64),
    title: z.string().trim().min(2).max(140),
    frequency: z.enum(["daily", "weekly"]),
    productUsed: z.string().trim().max(80).optional(),
  }),
  z.object({
    action: z.literal("delete_step"),
    stepId: z.string().trim().min(1).max(64),
  }),
  z.object({
    action: z.literal("set_products"),
    products: z.array(z.string().trim().min(1).max(80)).max(20),
  }),
  z.object({
    action: z.literal("log_haircut"),
    lastHaircutDate: z.string().trim().optional(),
    trimIntervalWeeks: z.number().int().min(1).max(24).optional(),
  }),
  z.object({
    action: z.literal("seed_routine"),
    steps: z
      .array(
        z.object({
          title: z.string().trim().min(2).max(140),
          frequency: z.enum(["daily", "weekly"]).default("daily"),
          productUsed: z.string().trim().max(80).optional(),
        })
      )
      .min(1)
      .max(6),
  }),
]);

export const ShareCardActionSchema = z.object({
  action: z.enum(["enable", "regenerate", "revoke"]).default("enable"),
});
