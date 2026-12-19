import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { SEED_CELEBRITIES } from "../lib/celebrity-catalogue-data";
import {
  getSeedCelebrityBySlug,
  loadCelebrityReferenceBuffer,
  scoreCelebrityLook,
} from "../lib/celebrity-service";
import { buildCelebrityTransferTryOnPrompt } from "../lib/prompts";
import { executeTryOnGenerate, type TryOnGenerateDeps } from "../lib/tryon-generate";
import type { TryOnEditInput, TryOnProvider } from "../lib/tryon-provider";
import { BarberCardSchema, SaveLookbookSchema, TryOnGenerateSchema } from "../lib/validators";

function createMinimalValidPngBase64(width = 256, height = 256): { base64: string; buffer: Buffer } {
  const buf = Buffer.alloc(256);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(buf, 0);
  buf.writeUInt32BE(13, 8);
  Buffer.from("IHDR").copy(buf, 12);
  buf.writeUInt32BE(width, 16);
  buf.writeUInt32BE(height, 20);
  buf[24] = 8;
  buf[25] = 2;
  return {
    base64: `data:image/png;base64,${buf.toString("base64")}`,
    buffer: buf,
  };
}

async function run() {
  console.log("=== CELEBRITY LOOKBOOK & MULTI-REFERENCE TRY-ON TEST SUITE ===");

  // 1. Seed completeness, face-shape coverage, cached JPEG files, CC attributions & blueprints
  assert.ok(
    SEED_CELEBRITIES.length >= 18,
    `Expected >= 18 celebrity entries, got ${SEED_CELEBRITIES.length}`
  );
  const coveredShapes = new Set<string>();
  const coveredGenders = new Set<string>();
  const seenSlugs = new Set<string>();

  for (const celeb of SEED_CELEBRITIES) {
    assert.ok(!seenSlugs.has(celeb.slug), `Duplicate slug: ${celeb.slug}`);
    seenSlugs.add(celeb.slug);
    assert.match(celeb.slug, /^[a-z0-9-]+$/, `Invalid slug format: ${celeb.slug}`);
    assert.equal(celeb.imageUrl, `/celebrities/${celeb.slug}.jpg`);

    const diskPath = path.join(process.cwd(), "public", "celebrities", `${celeb.slug}.jpg`);
    assert.ok(fs.existsSync(diskPath), `Missing cached portrait on disk: ${diskPath}`);
    const bytes = fs.readFileSync(diskPath);
    assert.ok(bytes.length > 2000, `Portrait too small (${bytes.length}B): ${celeb.slug}`);
    assert.equal(bytes[0], 0xff, `Expected JPEG magic byte 0 for ${celeb.slug}`);
    assert.equal(bytes[1], 0xd8, `Expected JPEG magic byte 1 for ${celeb.slug}`);
    assert.equal(bytes[2], 0xff, `Expected JPEG magic byte 2 for ${celeb.slug}`);

    assert.ok(celeb.imageAttribution.author.length >= 2, `Missing author for ${celeb.slug}`);
    assert.ok(celeb.imageAttribution.license.length >= 2, `Missing license for ${celeb.slug}`);
    assert.ok(
      celeb.imageAttribution.sourceUrl.startsWith("https://"),
      `Invalid attribution URL for ${celeb.slug}`
    );

    assert.ok(celeb.barberBlueprint.clipperGuards.length >= 5);
    assert.ok(celeb.barberBlueprint.topScissorTechnique.length >= 5);
    assert.ok(celeb.barberBlueprint.hairlineNapeDetails.length >= 5);
    assert.ok(celeb.barberBlueprint.beardMustacheTrim.length >= 5);
    assert.ok(celeb.barberBlueprint.stylingProducts.length >= 5);
    assert.ok(celeb.barberBlueprint.readThisToBarber.length >= 20);

    for (const s of celeb.faceShapes) coveredShapes.add(s);
    coveredGenders.add(celeb.genderFocus);
  }

  for (const shape of ["oval", "round", "square", "heart", "diamond", "oblong"]) {
    assert.ok(coveredShapes.has(shape), `Face shape missing from celebrity lookbook: ${shape}`);
  }
  assert.ok(coveredGenders.has("mens") && coveredGenders.has("womens"));
  console.log(
    `  PASS  ${SEED_CELEBRITIES.length} celebrities verified (all 6 face shapes, valid JPEGs, CC attributions & Barber Blueprints)`
  );

  // 2. Face-Shape Match Scoring
  const ryan = getSeedCelebrityBySlug("ryan-gosling");
  assert.ok(ryan, "Expected ryan-gosling in seed data");
  const directMatch = scoreCelebrityLook(ryan, {
    faceShape: "oval",
    hairTexture: "wavy",
    genderFocus: "mens",
  });
  const nonMatch = scoreCelebrityLook(ryan, {
    faceShape: "round",
    hairTexture: "coily",
    genderFocus: "womens",
  });
  assert.ok(directMatch.matchesFaceShape, "Expected oval to match ryan-gosling");
  assert.equal(directMatch.matchBadge, "Matches Your Oval Face");
  assert.ok(
    directMatch.matchScore > nonMatch.matchScore,
    `Expected direct match (${directMatch.matchScore}) > non-match (${nonMatch.matchScore})`
  );
  console.log(
    `  PASS  Face-shape scoring ranks direct match (${directMatch.matchScore}%) above non-match (${nonMatch.matchScore}%)`
  );

  // 3. Reference buffer loader & path traversal protection
  const validRefBuf = loadCelebrityReferenceBuffer("ryan-gosling");
  assert.ok(validRefBuf && validRefBuf.length > 2000);
  const traversalBuf = loadCelebrityReferenceBuffer("../package.json");
  assert.equal(traversalBuf, null, "Path traversal must be rejected");
  const unknownBuf = loadCelebrityReferenceBuffer("nonexistent-star");
  assert.equal(unknownBuf, null);
  console.log("  PASS  loadCelebrityReferenceBuffer loads valid JPEGs & blocks path traversal");

  // 4. Multi-reference transfer prompt builder
  const transferPrompt = buildCelebrityTransferTryOnPrompt({
    celebrityName: ryan.name,
    hairStyleName: ryan.hairStyleName,
    hairLengthSize: ryan.hairLengthSize,
    hairSilhouette: ryan.hairSilhouette,
    beardStyle: ryan.beardStyle,
    mustacheStyle: ryan.mustacheStyle,
    hairColorTone: ryan.hairColorTone,
  });
  assert.ok(transferPrompt.includes("input_image_0"));
  assert.ok(transferPrompt.includes("input_image_1"));
  assert.ok(transferPrompt.includes("keeping 100% of their exact facial identity"));
  console.log(
    "  PASS  buildCelebrityTransferTryOnPrompt enforces identity preservation + dual-image reference"
  );

  // 5. Multi-reference executeTryOnGenerate gates & provider invocation
  process.env.ENABLE_EXPERIMENTAL_FLUX2_TRYON = "true";
  const { base64: pngBase64, buffer: pngBuf } = createMinimalValidPngBase64(256, 256);
  let capturedInput: TryOnEditInput | null = null;
  let persistedCelebritySlug: string | undefined;

  const mockProvider: TryOnProvider = {
    name: "cloudflare-flux2-klein-4b",
    modelUsed: "@cf/black-forest-labs/flux-2-klein-4b",
    isExperimental: true,
    isConfigured: () => true,
    generateEdit: async (input) => {
      capturedInput = input;
      return {
        imageBuffer: pngBuf,
        providerName: "cloudflare-flux2-klein-4b",
        modelUsed: "@cf/black-forest-labs/flux-2-klein-4b",
        latencyMs: 510,
      };
    },
  };

  const baseDeps: TryOnGenerateDeps = {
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
    findStyleByIdOrSlug: async () => null,
    findCelebrityBySlug: async (slug) => getSeedCelebrityBySlug(slug),
    loadCelebrityReference: loadCelebrityReferenceBuffer,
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
    storeTryOnImage: async () => ({ publicId: "private/mock-tryon" }),
    persistTryOnJob: async (data) => {
      persistedCelebritySlug = data.celebritySlug;
      return { id: "507f1f77bcf86cd799439099", privateRoute: null };
    },
  };

  // 5a. Auth checked before validation (invalid body + unauth => 401)
  const unauthRes = await executeTryOnGenerate(
    { invalid: true },
    { ...baseDeps, getUser: async () => null }
  );
  assert.equal(unauthRes.status, 401);

  // 5b. Authenticated invalid body => 400
  const badJsonRes = await executeTryOnGenerate({ invalid: true }, baseDeps);
  assert.equal(badJsonRes.status, 400);

  // 5c. Missing external consent => 403
  const noConsentRes = await executeTryOnGenerate(
    {
      analysisId: "507f1f77bcf86cd799439012",
      celebritySlug: "ryan-gosling",
      resizedImageBase64: pngBase64,
    },
    {
      ...baseDeps,
      getConsent: async () => ({
        processForAnalysis: true,
        storeImageForHistory: false,
        externalGenerativePreview: false,
        academicEvaluationUse: false,
      }),
    }
  );
  assert.equal(noConsentRes.status, 403);

  // 5d. Quota exceeded => 429
  const quotaRes = await executeTryOnGenerate(
    {
      analysisId: "507f1f77bcf86cd799439012",
      celebritySlug: "ryan-gosling",
      resizedImageBase64: pngBase64,
    },
    {
      ...baseDeps,
      consumeQuota: async () => ({
        allowed: false,
        used: 5,
        limit: 5,
        remaining: 0,
      }),
    }
  );
  assert.equal(quotaRes.status, 429);

  // 5e. Unknown celebritySlug => 404
  const unknownCelebRes = await executeTryOnGenerate(
    {
      analysisId: "507f1f77bcf86cd799439012",
      celebritySlug: "does-not-exist",
      resizedImageBase64: pngBase64,
    },
    baseDeps
  );
  assert.equal(unknownCelebRes.status, 404);

  // 5f. Valid multi-reference celebrity try-on => 201 + referenceImageBuffer passed!
  const successRes = await executeTryOnGenerate(
    {
      analysisId: "507f1f77bcf86cd799439012",
      celebritySlug: "ryan-gosling",
      resizedImageBase64: pngBase64,
      width: 256,
      height: 256,
    },
    baseDeps
  );
  assert.equal(successRes.status, 201, `Expected 201, got ${successRes.status}`);
  assert.equal(successRes.body.multiReference, true);
  assert.equal(successRes.body.celebritySlug, "ryan-gosling");
  assert.equal(successRes.body.celebrityName, "Ryan Gosling");
  assert.ok(
    typeof (successRes.body.celebrityBlueprint as { readThisToBarber?: string })?.readThisToBarber ===
      "string"
  );
  assert.ok(capturedInput !== null, "Expected provider generateEdit to be called");
  const refInput = capturedInput as TryOnEditInput;
  assert.ok(
    refInput.referenceImageBuffer && refInput.referenceImageBuffer.length > 2000,
    "Expected referenceImageBuffer (input_image_1) to be passed to FLUX.2 provider"
  );
  assert.equal(persistedCelebritySlug, "ryan-gosling");
  console.log(
    "  PASS  Multi-reference TryOnGenerate enforces 401/400/403/429/404 and passes input_image_1 on 201"
  );

  // 6. Validators: TryOnGenerateSchema, SaveLookbookSchema, BarberCardSchema
  assert.ok(
    TryOnGenerateSchema.safeParse({
      analysisId: "507f1f77bcf86cd799439012",
      celebritySlug: "fawad-khan",
    }).success
  );
  assert.ok(
    !TryOnGenerateSchema.safeParse({
      analysisId: "507f1f77bcf86cd799439012",
    }).success
  );
  assert.ok(
    SaveLookbookSchema.safeParse({
      analysisId: "507f1f77bcf86cd799439012",
      tryOnJobId: "507f1f77bcf86cd799439099",
      provider: "cloudflare-flux2-klein-4b",
      modelUsed: "@cf/black-forest-labs/flux-2-klein-4b",
    }).success
  );
  assert.ok(
    BarberCardSchema.safeParse({
      title: `${ryan.name} — ${ryan.hairStyleName}`,
      hairstyleName: `${ryan.name} — ${ryan.hairStyleName}`,
      topStyle: ryan.hairSilhouette,
      topLength: ryan.hairLengthSize,
      sideStyle: ryan.barberBlueprint.clipperGuards,
      fadeType: ryan.barberBlueprint.hairlineNapeDetails,
      backStyle: ryan.barberBlueprint.hairlineNapeDetails,
      stylingInstructions: ryan.barberBlueprint.stylingProducts,
      barberBlueprint: {
        clipperGuardProgression: ryan.barberBlueprint.clipperGuards,
        topScissorTechnique: ryan.barberBlueprint.topScissorTechnique,
        hairlineAndNape: ryan.barberBlueprint.hairlineNapeDetails,
        beardAndMustacheTrim: ryan.barberBlueprint.beardMustacheTrim,
        readThisToBarber: ryan.barberBlueprint.readThisToBarber,
      },
      referenceImageUrl: ryan.imageUrl,
    }).success
  );
  console.log("  PASS  Zod schemas validate celebrity try-on, Lookbook save, and Barber Blueprint card");

  console.log("\nALL CELEBRITY LOOKBOOK & MULTI-REFERENCE TESTS PASSED!");
}

run().catch((err) => {
  console.error("Celebrity Test Failed:", err);
  process.exit(1);
});
