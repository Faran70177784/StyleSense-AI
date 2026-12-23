import assert from "node:assert/strict";
import { executeTryOnGenerate, type TryOnGenerateDeps } from "../lib/tryon-generate";
import { buildIdentityPreservingTryOnPrompt } from "../lib/prompts";
import { getTryOnCapabilities, type TryOnProvider } from "../lib/tryon-provider";
import { evaluateManualComboFit, buildBarberExecutionBlueprint } from "../lib/recommender";
import { TryOnGenerateSchema, BarberCardSchema } from "../lib/validators";

// Valid 64x64 minimal binary PNG buffer built dynamically for realistic upload/provider tests
function createMinimalValidPngBase64(width = 128, height = 128): { base64: string; buffer: Buffer } {
  // Minimal valid PNG signature + IHDR chunk (enough for hasValidImageMagicBytes & IHDR dimension reader)
  const buf = Buffer.alloc(33);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(buf, 0);
  buf.writeUInt32BE(13, 8);
  Buffer.from("IHDR").copy(buf, 12);
  buf.writeUInt32BE(width, 16);
  buf.writeUInt32BE(height, 20);
  buf[24] = 8; // bit depth
  buf[25] = 2; // color type RGB
  return {
    base64: `data:image/png;base64,${buf.toString("base64")}`,
    buffer: buf,
  };
}

const VALID_STYLE = {
  _id: "507f1f77bcf86cd799439021",
  name: "French Crop with Low Taper",
  category: "men_hair",
  barberSpec: {
    topStyle: "Textured forward-swept crop",
    topLength: "1.5 - 2 inches on top",
    sideStyle: "Low drop taper around ears",
    fadeType: "Low skin taper fade",
    backStyle: "Blended natural nape",
  },
};

const VALID_BEARD = {
  _id: "507f1f77bcf86cd799439022",
  name: "Short Boxed Beard",
  category: "beard",
  barberSpec: {
    topStyle: "3-5mm short boxed outline",
    topLength: "4mm uniform clipper guard",
    sideStyle: "Tapered sideburn blend",
    fadeType: "Cheekline razor crisp finish",
    backStyle: "Two fingers above Adam's apple",
    beardDetails: "Defined cheeklines with crisp neckline two fingers above Adam's apple",
  },
};

function makeBaseDeps(overrides?: Partial<TryOnGenerateDeps>): TryOnGenerateDeps {
  const { buffer } = createMinimalValidPngBase64(256, 256);

  const mockProvider: TryOnProvider = {
    name: "cloudflare-flux2-klein-4b",
    modelUsed: "@cf/black-forest-labs/flux-2-klein-4b",
    isExperimental: true,
    isConfigured: () => true,
    generateEdit: async () => ({
      imageBuffer: buffer,
      providerName: "cloudflare-flux2-klein-4b",
      modelUsed: "@cf/black-forest-labs/flux-2-klein-4b",
      latencyMs: 420,
    }),
  };

  return {
    getUser: async () => ({ id: "507f1f77bcf86cd799439011" }),
    ensureDb: async () => {},
    findOwnedSession: async (analysisId, userId) =>
      analysisId === "507f1f77bcf86cd799439012" && userId === "507f1f77bcf86cd799439011"
        ? { _id: analysisId, sourceImagePublicId: "ephemeral", confirmedFaceShape: "oval" }
        : null,
    getConsent: async () => ({
      processForAnalysis: true,
      storeImageForHistory: false,
      externalGenerativePreview: true,
      academicEvaluationUse: false,
    }),
    findStyleByIdOrSlug: async (idOrSlug) => {
      if (idOrSlug === VALID_STYLE._id) return VALID_STYLE;
      if (idOrSlug === VALID_BEARD._id) return VALID_BEARD;
      return null;
    },
    findSessionTraits: async () => ({
      faceShape: "oval",
      hairTexture: "wavy",
      hairDensity: "medium",
      currentColor: "dark brown",
    }),
    consumeQuota: async () => ({
      allowed: true,
      used: 1,
      limit: 5,
      remaining: 4,
    }),
    getProvider: () => mockProvider,
    storeTryOnImage: async () => ({ publicId: "stylesense/u1/tryons/mock-id" }),
    persistTryOnJob: async () => ({
      id: "507f1f77bcf86cd799439099",
      privateRoute: null,
    }),
    ...overrides,
  };
}

async function run() {
  console.log("=== VIRTUAL TRY-ON PIPELINE & SECURITY TESTS ===");
  const { base64 } = createMinimalValidPngBase64(256, 256);

  // 1. Auth required -> 401
  const unauthRes = await executeTryOnGenerate(
    { analysisId: "507f1f77bcf86cd799439012", hairstyleId: VALID_STYLE._id },
    makeBaseDeps({ getUser: async () => null })
  );
  assert.equal(unauthRes.status, 401);
  assert.equal(unauthRes.body.code, "UNAUTHORIZED");
  console.log("  PASS [1] Unauthenticated request rejected -> 401 UNAUTHORIZED");

  // 2. Payload validation -> 400
  const invalidPayload = await executeTryOnGenerate({ analysisId: "" }, makeBaseDeps());
  assert.equal(invalidPayload.status, 400);
  assert.equal(invalidPayload.body.code, "VALIDATION_ERROR");
  console.log("  PASS [2] Invalid Zod payload rejected -> 400 VALIDATION_ERROR");

  // 3. Cross-user analysisId IDOR protection -> 404
  const idorRes = await executeTryOnGenerate(
    {
      analysisId: "507f1f77bcf86cd799439999",
      hairstyleId: VALID_STYLE._id,
      resizedImageBase64: base64,
    },
    makeBaseDeps()
  );
  assert.equal(idorRes.status, 404);
  assert.equal(idorRes.body.code, "NOT_FOUND");
  console.log("  PASS [3] Cross-user / non-owned analysisId rejected -> 404 NOT_FOUND");

  // 4. External consent enforcement -> 403 EXTERNAL_CONSENT_REQUIRED
  const noConsentRes = await executeTryOnGenerate(
    {
      analysisId: "507f1f77bcf86cd799439012",
      hairstyleId: VALID_STYLE._id,
      resizedImageBase64: base64,
    },
    makeBaseDeps({
      getConsent: async () => ({
        processForAnalysis: true,
        storeImageForHistory: true,
        externalGenerativePreview: false,
        academicEvaluationUse: false,
      }),
    })
  );
  assert.equal(noConsentRes.status, 403);
  assert.equal(noConsentRes.body.code, "EXTERNAL_CONSENT_REQUIRED");
  console.log("  PASS [4] Missing external opt-in consent rejected -> 403 EXTERNAL_CONSENT_REQUIRED");

  // 5. Disabled feature flag (`ENABLE_EXPERIMENTAL_FLUX2_TRYON=false`) -> 503 TRYON_DISABLED + zero quota consumed
  let quotaCalledWhenDisabled = false;
  const disabledProvider: TryOnProvider = {
    name: "cloudflare-flux2-klein-4b",
    modelUsed: "@cf/black-forest-labs/flux-2-klein-4b",
    isExperimental: true,
    isConfigured: () => false,
    generateEdit: async () => {
      throw new Error("Should not invoke provider when disabled");
    },
  };
  const disabledRes = await executeTryOnGenerate(
    {
      analysisId: "507f1f77bcf86cd799439012",
      hairstyleId: VALID_STYLE._id,
      beardId: VALID_BEARD._id,
      resizedImageBase64: base64,
    },
    makeBaseDeps({
      getProvider: () => disabledProvider,
      consumeQuota: async () => {
        quotaCalledWhenDisabled = true;
        return { allowed: true, used: 1, limit: 5, remaining: 4 };
      },
    })
  );
  assert.equal(disabledRes.status, 503);
  assert.equal(disabledRes.body.code, "TRYON_DISABLED");
  assert.equal(disabledRes.body.fallbackMode, "on_device_preview");
  assert.equal(quotaCalledWhenDisabled, false);
  assert.ok(String(disabledRes.body.prompt).includes("French Crop with Low Taper"));
  console.log("  PASS [5] Disabled provider returns 503 TRYON_DISABLED with prompt fallback and consumes 0 quota");

  // 6. Daily quota enforcement -> 429 DAILY_LIMIT_REACHED
  const quotaBlockedRes = await executeTryOnGenerate(
    {
      analysisId: "507f1f77bcf86cd799439012",
      hairstyleId: VALID_STYLE._id,
      resizedImageBase64: base64,
    },
    makeBaseDeps({
      consumeQuota: async () => ({
        allowed: false,
        used: 5,
        limit: 5,
        remaining: 0,
        code: "DAILY_LIMIT_REACHED",
      }),
    })
  );
  assert.equal(quotaBlockedRes.status, 429);
  assert.equal(quotaBlockedRes.body.code, "DAILY_LIMIT_REACHED");
  console.log("  PASS [6] Exhausted daily quota blocked -> 429 DAILY_LIMIT_REACHED");

  // 7. Corrupt image output returned from provider -> 502 INVALID_PROVIDER_OUTPUT
  const corruptRes = await executeTryOnGenerate(
    {
      analysisId: "507f1f77bcf86cd799439012",
      hairstyleId: VALID_STYLE._id,
      resizedImageBase64: base64,
    },
    makeBaseDeps({
      getProvider: () => ({
        name: "fal-flux-dev",
        modelUsed: "fal-ai/flux-dev/image-to-image",
        isExperimental: true,
        isConfigured: () => true,
        generateEdit: async () => ({
          imageBuffer: Buffer.from("not-an-image"),
          providerName: "fal-flux-dev",
          modelUsed: "fal-ai/flux-dev/image-to-image",
          latencyMs: 120,
        }),
      }),
    })
  );
  assert.equal(corruptRes.status, 502);
  assert.equal(corruptRes.body.code, "INVALID_PROVIDER_OUTPUT");
  console.log("  PASS [7] Corrupt external provider bytes rejected -> 502 INVALID_PROVIDER_OUTPUT");

  // 8. End-to-end mocked configured provider success -> 201 Created (Look A vs Look B slot persistence)
  let capturedJobSaved = false;
  let capturedJobPayload: {
    hairstyleName?: string;
    beardName?: string;
    lookSlot?: string;
    targetColorName?: string;
  } = {};
  const successRes = await executeTryOnGenerate(
    {
      analysisId: "507f1f77bcf86cd799439012",
      hairstyleId: VALID_STYLE._id,
      beardId: VALID_BEARD._id,
      lookSlot: "A",
      targetColorName: "Warm Chestnut",
      customNotes: "Keep natural hairline sharp",
      resizedImageBase64: base64,
    },
    makeBaseDeps({
      persistTryOnJob: async (data) => {
        capturedJobSaved = true;
        capturedJobPayload = {
          hairstyleName: data.hairstyleName,
          beardName: data.beardName,
          lookSlot: data.lookSlot,
          targetColorName: data.targetColorName,
        };
        return { id: "507f1f77bcf86cd799439077", privateRoute: null };
      },
    })
  );
  assert.equal(successRes.status, 201);
  assert.equal(successRes.body.isLiveGenerative, true);
  assert.equal(successRes.body.provider, "cloudflare-flux2-klein-4b");
  assert.equal(successRes.body.quotaRemaining, 4);
  assert.equal(successRes.body.lookSlot, "A");
  assert.equal(successRes.body.targetColorName, "Warm Chestnut");
  assert.equal(capturedJobSaved, true);
  assert.equal(capturedJobPayload.hairstyleName, "French Crop with Low Taper");
  assert.equal(capturedJobPayload.beardName, "Short Boxed Beard");
  assert.equal(capturedJobPayload.lookSlot, "A");
  assert.equal(capturedJobPayload.targetColorName, "Warm Chestnut");

  // Verify Look B slot persistence cleanly
  const lookBRes = await executeTryOnGenerate(
    {
      analysisId: "507f1f77bcf86cd799439012",
      hairstyleId: VALID_STYLE._id,
      lookSlot: "B",
      targetColorName: "Rich Espresso",
      resizedImageBase64: base64,
    },
    makeBaseDeps({
      persistTryOnJob: async (data) => {
        assert.equal(data.lookSlot, "B");
        assert.equal(data.targetColorName, "Rich Espresso");
        return { id: "507f1f77bcf86cd799439078", privateRoute: null };
      },
    })
  );
  assert.equal(lookBRes.status, 201);
  assert.equal(lookBRes.body.lookSlot, "B");
  console.log("  PASS [8] Mocked generative provider succeeds -> 201 Created with Look A/B & TryOnJob persistence");

  // 9. Identity-preserving prompt check (size/length, silhouette, beard+mustache, color) + zero-budget flag check
  const promptText = buildIdentityPreservingTryOnPrompt({
    hairstyleName: VALID_STYLE.name,
    barberSpec: VALID_STYLE.barberSpec,
    hairLengthSize: VALID_STYLE.barberSpec.topLength,
    hairSilhouette: VALID_STYLE.barberSpec.topStyle,
    targetColorName: "Warm Chestnut",
    beardName: VALID_BEARD.name,
    beardDetails: VALID_BEARD.barberSpec.beardDetails,
    faceShape: "oval",
    hairTexture: "wavy",
    customNotes: "Matte clay finish",
  });
  assert.ok(promptText.includes("exact person in the reference photo"));
  assert.ok(promptText.includes("1.5 - 2 inches on top"));
  assert.ok(promptText.includes("Short Boxed Beard"));
  assert.ok(promptText.includes("mustache"));
  assert.ok(promptText.includes("Warm Chestnut"));
  assert.ok(promptText.includes("Matte clay finish"));

  const naturalEspressoPrompt = buildIdentityPreservingTryOnPrompt({
    hairstyleName: VALID_STYLE.name,
    barberSpec: VALID_STYLE.barberSpec,
    targetColorName: "Rich Natural Espresso",
  });
  assert.ok(naturalEspressoPrompt.includes("Rich Natural Espresso"));

  const originalFlag = process.env.ENABLE_EXPERIMENTAL_FLUX2_TRYON;
  process.env.ENABLE_EXPERIMENTAL_FLUX2_TRYON = "false";
  const caps = getTryOnCapabilities();
  assert.equal(caps.externalEnabled, false);
  assert.equal(caps.providerConfigured, false);
  if (originalFlag === undefined) delete process.env.ENABLE_EXPERIMENTAL_FLUX2_TRYON;
  else process.env.ENABLE_EXPERIMENTAL_FLUX2_TRYON = originalFlag;
  console.log("  PASS [9] Explicit FLUX prompt (length, silhouette, beard/mustache, tone) & zero-budget capability checks passed");

  // 10. Dual-mode selectionMode (auto/manual), mustacheStyle, Manual Fit Score across all 6 face shapes & Barber Blueprint
  assert.ok(
    TryOnGenerateSchema.safeParse({
      analysisId: "507f1f77bcf86cd799439012",
      hairstyleId: VALID_STYLE._id,
      beardId: VALID_BEARD._id,
      mustacheStyle: "Handlebar",
      selectionMode: "manual",
      lookSlot: "B",
    }).success
  );
  assert.ok(
    !TryOnGenerateSchema.safeParse({
      analysisId: "507f1f77bcf86cd799439012",
      hairstyleId: VALID_STYLE._id,
      selectionMode: "invalid_mode",
    }).success
  );

  let persistedMustache: string | undefined;
  let persistedMode: string | undefined;
  const manualModeRes = await executeTryOnGenerate(
    {
      analysisId: "507f1f77bcf86cd799439012",
      hairstyleId: VALID_STYLE._id,
      beardId: "clean_shaven",
      mustacheStyle: "Tapered Pencil",
      selectionMode: "manual",
      lookSlot: "B",
      resizedImageBase64: base64,
    },
    makeBaseDeps({
      persistTryOnJob: async (data) => {
        persistedMustache = data.mustacheStyle;
        persistedMode = data.selectionMode;
        return { id: "507f1f77bcf86cd799439088", privateRoute: null };
      },
    })
  );
  assert.equal(manualModeRes.status, 201);
  assert.equal(manualModeRes.body.selectionMode, "manual");
  assert.equal(manualModeRes.body.mustacheStyle, "Tapered Pencil");
  assert.equal(persistedMustache, "Tapered Pencil");
  assert.equal(persistedMode, "manual");
  assert.ok(String(manualModeRes.body.prompt).toLowerCase().includes("tapered pencil"));

  for (const shape of ["oval", "round", "square", "oblong", "heart", "diamond"]) {
    const fit = evaluateManualComboFit({
      hairstyle: {
        name: VALID_STYLE.name,
        suitableFaceShapes: ["oval", "heart", "square"],
        suitableTextures: ["wavy", "straight"],
        suitableDensities: ["medium"],
        barberSpec: VALID_STYLE.barberSpec,
      },
      beardName: VALID_BEARD.name,
      mustacheStyle: "Natural Chevron",
      faceShape: shape,
      hairTexture: "wavy",
      hairDensity: "medium",
    });
    assert.ok(fit.score >= 42 && fit.score <= 98, `Fit score out of bounds for ${shape}: ${fit.score}`);
    assert.ok(fit.badge.toLowerCase().includes(shape), `Badge missing shape ${shape}: ${fit.badge}`);
    assert.ok(fit.tip.length >= 10);
  }

  const bp = buildBarberExecutionBlueprint(
    {
      ...VALID_STYLE,
      barberSpec: {
        ...VALID_STYLE.barberSpec,
        stylingInstructions: "Apply matte clay",
      },
    },
    {
      beardName: VALID_BEARD.name,
      mustacheStyle: "Handlebar",
      faceShape: "heart",
    }
  );
  assert.ok(bp.beardAndMustacheTrim.includes("Handlebar"));
  assert.ok(bp.readThisToBarber.includes("Handlebar"));
  assert.ok(
    BarberCardSchema.safeParse({
      hairstyleName: VALID_STYLE.name,
      beardStyleName: VALID_BEARD.name,
      mustacheStyleName: "Handlebar",
      topStyle: VALID_STYLE.barberSpec.topStyle,
      topLength: VALID_STYLE.barberSpec.topLength,
      sideStyle: VALID_STYLE.barberSpec.sideStyle,
      fadeType: VALID_STYLE.barberSpec.fadeType,
      backStyle: VALID_STYLE.barberSpec.backStyle,
      stylingInstructions: "Apply matte clay",
      barberBlueprint: bp,
    }).success
  );
  console.log("  PASS [10] Dual-mode selectionMode, mustacheStyle, 6-shape Manual Fit Score & BarberCard blueprint verified");

  console.log("\nAll 10 generative try-on, Dual-Mode & Look A/B tests passed!");
}

run().catch((err) => {
  console.error("Try-on tests failed:", err);
  process.exit(1);
});
