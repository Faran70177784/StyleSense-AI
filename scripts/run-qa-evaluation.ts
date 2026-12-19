import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { estimateFaceShape, validateFaceQuality, type FaceShape } from "../lib/face-shape";
import { rankStylesForProfile } from "../lib/recommender";
import { SEED_STYLES } from "../lib/style-catalogue-data";
import { GroundedExplanationsSchema } from "../lib/ai";
import { CloudflareFlux2Klein4BProvider, TryOnProviderError } from "../lib/tryon-provider";
import { ContactSchema, ConsentSchema, BarberCardSchema, AdminStyleSchema, MAX_UPLOAD_BYTES } from "../lib/validators";

const SHAPES: FaceShape[] = ["oval", "round", "square", "oblong", "heart", "diamond"];

// 30-case controlled multi-condition geometric evaluation benchmark (5 variations per face shape:
// ideal frontal, slight tilt, dim lighting, borderline proportion shift, and heavy-beard/bangs noise)
const EVAL_CASES: Array<{
  id: string;
  expected: FaceShape;
  condition: string;
  ratios: { lengthToWidth: number; foreheadToJaw: number; cheekboneToJaw: number; chinAngleDeg: number };
  quality: { yawDeg: number; pitchDeg: number; brightnessScore: number };
}> = [
  // Oval (5)
  { id: "EV-01", expected: "oval", condition: "Ideal frontal", ratios: { lengthToWidth: 1.43, foreheadToJaw: 1.13, cheekboneToJaw: 1.19, chinAngleDeg: 118 }, quality: { yawDeg: 1, pitchDeg: 0, brightnessScore: 0.55 } },
  { id: "EV-02", expected: "oval", condition: "Slight tilt (12°)", ratios: { lengthToWidth: 1.40, foreheadToJaw: 1.10, cheekboneToJaw: 1.17, chinAngleDeg: 119 }, quality: { yawDeg: 12, pitchDeg: 3, brightnessScore: 0.52 } },
  { id: "EV-03", expected: "oval", condition: "Dim lighting", ratios: { lengthToWidth: 1.45, foreheadToJaw: 1.14, cheekboneToJaw: 1.16, chinAngleDeg: 117 }, quality: { yawDeg: 2, pitchDeg: -2, brightnessScore: 0.24 } },
  { id: "EV-04", expected: "oval", condition: "Borderline long", ratios: { lengthToWidth: 1.54, foreheadToJaw: 1.09, cheekboneToJaw: 1.12, chinAngleDeg: 120 }, quality: { yawDeg: 3, pitchDeg: 1, brightnessScore: 0.60 } },
  { id: "EV-05", expected: "oval", condition: "Heavy beard jaw noise", ratios: { lengthToWidth: 1.38, foreheadToJaw: 1.03, cheekboneToJaw: 1.06, chinAngleDeg: 129 }, quality: { yawDeg: 4, pitchDeg: 2, brightnessScore: 0.50 } },

  // Round (5)
  { id: "EV-06", expected: "round", condition: "Ideal frontal", ratios: { lengthToWidth: 1.14, foreheadToJaw: 1.06, cheekboneToJaw: 1.13, chinAngleDeg: 133 }, quality: { yawDeg: 0, pitchDeg: 1, brightnessScore: 0.58 } },
  { id: "EV-07", expected: "round", condition: "Slight tilt (11°)", ratios: { lengthToWidth: 1.17, foreheadToJaw: 1.05, cheekboneToJaw: 1.11, chinAngleDeg: 131 }, quality: { yawDeg: 11, pitchDeg: -2, brightnessScore: 0.50 } },
  { id: "EV-08", expected: "round", condition: "Bright studio", ratios: { lengthToWidth: 1.12, foreheadToJaw: 1.07, cheekboneToJaw: 1.14, chinAngleDeg: 134 }, quality: { yawDeg: 2, pitchDeg: 0, brightnessScore: 0.78 } },
  { id: "EV-09", expected: "round", condition: "Borderline square jaw", ratios: { lengthToWidth: 1.19, foreheadToJaw: 1.03, cheekboneToJaw: 1.05, chinAngleDeg: 135 }, quality: { yawDeg: 1, pitchDeg: 2, brightnessScore: 0.55 } },
  { id: "EV-10", expected: "round", condition: "Dim lighting", ratios: { lengthToWidth: 1.16, foreheadToJaw: 1.04, cheekboneToJaw: 1.12, chinAngleDeg: 132 }, quality: { yawDeg: 3, pitchDeg: 0, brightnessScore: 0.25 } },

  // Square (5)
  { id: "EV-11", expected: "square", condition: "Ideal frontal", ratios: { lengthToWidth: 1.22, foreheadToJaw: 1.01, cheekboneToJaw: 1.03, chinAngleDeg: 137 }, quality: { yawDeg: 1, pitchDeg: 0, brightnessScore: 0.56 } },
  { id: "EV-12", expected: "square", condition: "Slight tilt (13°)", ratios: { lengthToWidth: 1.24, foreheadToJaw: 1.02, cheekboneToJaw: 1.05, chinAngleDeg: 135 }, quality: { yawDeg: 13, pitchDeg: 2, brightnessScore: 0.51 } },
  { id: "EV-13", expected: "square", condition: "Dim lighting", ratios: { lengthToWidth: 1.21, foreheadToJaw: 1.00, cheekboneToJaw: 1.04, chinAngleDeg: 138 }, quality: { yawDeg: 2, pitchDeg: -1, brightnessScore: 0.23 } },
  { id: "EV-14", expected: "square", condition: "Full beard", ratios: { lengthToWidth: 1.25, foreheadToJaw: 1.03, cheekboneToJaw: 1.04, chinAngleDeg: 134 }, quality: { yawDeg: 3, pitchDeg: 1, brightnessScore: 0.55 } },
  { id: "EV-15", expected: "square", condition: "Borderline round", ratios: { lengthToWidth: 1.17, foreheadToJaw: 1.04, cheekboneToJaw: 1.10, chinAngleDeg: 133 }, quality: { yawDeg: 2, pitchDeg: 2, brightnessScore: 0.58 } },

  // Oblong (5)
  { id: "EV-16", expected: "oblong", condition: "Ideal frontal", ratios: { lengthToWidth: 1.63, foreheadToJaw: 1.06, cheekboneToJaw: 1.08, chinAngleDeg: 122 }, quality: { yawDeg: 0, pitchDeg: 0, brightnessScore: 0.55 } },
  { id: "EV-17", expected: "oblong", condition: "Slight tilt (10°)", ratios: { lengthToWidth: 1.60, foreheadToJaw: 1.07, cheekboneToJaw: 1.09, chinAngleDeg: 121 }, quality: { yawDeg: 10, pitchDeg: 1, brightnessScore: 0.54 } },
  { id: "EV-18", expected: "oblong", condition: "Long beard elongation", ratios: { lengthToWidth: 1.68, foreheadToJaw: 1.05, cheekboneToJaw: 1.07, chinAngleDeg: 123 }, quality: { yawDeg: 2, pitchDeg: -1, brightnessScore: 0.50 } },
  { id: "EV-19", expected: "oblong", condition: "Dim lighting", ratios: { lengthToWidth: 1.61, foreheadToJaw: 1.08, cheekboneToJaw: 1.10, chinAngleDeg: 122 }, quality: { yawDeg: 1, pitchDeg: 0, brightnessScore: 0.24 } },
  { id: "EV-20", expected: "oblong", condition: "Borderline oval (bangs)", ratios: { lengthToWidth: 1.48, foreheadToJaw: 1.10, cheekboneToJaw: 1.15, chinAngleDeg: 119 }, quality: { yawDeg: 2, pitchDeg: 1, brightnessScore: 0.58 } },

  // Heart (5)
  { id: "EV-21", expected: "heart", condition: "Ideal frontal", ratios: { lengthToWidth: 1.38, foreheadToJaw: 1.29, cheekboneToJaw: 1.24, chinAngleDeg: 99 }, quality: { yawDeg: 1, pitchDeg: 0, brightnessScore: 0.60 } },
  { id: "EV-22", expected: "heart", condition: "Slight tilt (12°)", ratios: { lengthToWidth: 1.37, foreheadToJaw: 1.26, cheekboneToJaw: 1.23, chinAngleDeg: 101 }, quality: { yawDeg: 12, pitchDeg: 2, brightnessScore: 0.52 } },
  { id: "EV-23", expected: "heart", condition: "Dim lighting", ratios: { lengthToWidth: 1.39, foreheadToJaw: 1.28, cheekboneToJaw: 1.25, chinAngleDeg: 100 }, quality: { yawDeg: 2, pitchDeg: -1, brightnessScore: 0.24 } },
  { id: "EV-24", expected: "heart", condition: "Bright lighting", ratios: { lengthToWidth: 1.36, foreheadToJaw: 1.30, cheekboneToJaw: 1.23, chinAngleDeg: 98 }, quality: { yawDeg: 0, pitchDeg: 0, brightnessScore: 0.80 } },
  { id: "EV-25", expected: "heart", condition: "Borderline diamond", ratios: { lengthToWidth: 1.42, foreheadToJaw: 1.14, cheekboneToJaw: 1.26, chinAngleDeg: 102 }, quality: { yawDeg: 2, pitchDeg: 1, brightnessScore: 0.55 } },

  // Diamond (5)
  { id: "EV-26", expected: "diamond", condition: "Ideal frontal", ratios: { lengthToWidth: 1.44, foreheadToJaw: 1.03, cheekboneToJaw: 1.29, chinAngleDeg: 103 }, quality: { yawDeg: 0, pitchDeg: 0, brightnessScore: 0.56 } },
  { id: "EV-27", expected: "diamond", condition: "Slight tilt (11°)", ratios: { lengthToWidth: 1.43, foreheadToJaw: 1.05, cheekboneToJaw: 1.27, chinAngleDeg: 105 }, quality: { yawDeg: 11, pitchDeg: -2, brightnessScore: 0.53 } },
  { id: "EV-28", expected: "diamond", condition: "Dim lighting", ratios: { lengthToWidth: 1.45, foreheadToJaw: 1.04, cheekboneToJaw: 1.28, chinAngleDeg: 104 }, quality: { yawDeg: 2, pitchDeg: 1, brightnessScore: 0.23 } },
  { id: "EV-29", expected: "diamond", condition: "Bright lighting", ratios: { lengthToWidth: 1.44, foreheadToJaw: 1.02, cheekboneToJaw: 1.30, chinAngleDeg: 102 }, quality: { yawDeg: 1, pitchDeg: 0, brightnessScore: 0.79 } },
  { id: "EV-30", expected: "diamond", condition: "Frontal with stubble", ratios: { lengthToWidth: 1.45, foreheadToJaw: 1.06, cheekboneToJaw: 1.26, chinAngleDeg: 106 }, quality: { yawDeg: 3, pitchDeg: 0, brightnessScore: 0.55 } },
];

async function run() {
  console.log("=== 1. MANUALLY CONSTRUCTED 30-CASE GEOMETRIC FIXTURE (NOT REAL-PHOTO ACCURACY) ===");
  const tp: Record<FaceShape, number> = { oval: 0, round: 0, square: 0, oblong: 0, heart: 0, diamond: 0 };
  const fp: Record<FaceShape, number> = { oval: 0, round: 0, square: 0, oblong: 0, heart: 0, diamond: 0 };
  const fn: Record<FaceShape, number> = { oval: 0, round: 0, square: 0, oblong: 0, heart: 0, diamond: 0 };

  let correct = 0;
  let top2Correct = 0;
  const failures: string[] = [];

  for (const tc of EVAL_CASES) {
    const res = estimateFaceShape(tc.ratios, tc.quality);
    if (res.estimatedFaceShape === tc.expected) {
      correct += 1;
      top2Correct += 1;
      tp[tc.expected] += 1;
    } else {
      if (res.secondaryFaceShape === tc.expected) top2Correct += 1;
      if (res.estimatedFaceShape !== "inconclusive") {
        fp[res.estimatedFaceShape] += 1;
      }
      fn[tc.expected] += 1;
      failures.push(
        `${tc.id} (${tc.condition}): expected=${tc.expected}, got=${res.estimatedFaceShape} (top2=${res.secondaryFaceShape}, quality=${res.analysisQuality})`
      );
    }
  }

  let macroP = 0,
    macroR = 0,
    macroF1 = 0;

  for (const s of SHAPES) {
    const p = tp[s] + fp[s] > 0 ? tp[s] / (tp[s] + fp[s]) : 0;
    const r = tp[s] + fn[s] > 0 ? tp[s] / (tp[s] + fn[s]) : 0;
    const f1 = p + r > 0 ? (2 * p * r) / (p + r) : 0;
    macroP += p;
    macroR += r;
    macroF1 += f1;
    console.log(
      `  ${s.padEnd(8)} Precision=${(p * 100).toFixed(1)}%  Recall=${(r * 100).toFixed(1)}%  F1=${(
        f1 * 100
      ).toFixed(1)}%`
    );
  }

  console.log(
    `\n  Top-1 Accuracy: ${correct}/${EVAL_CASES.length} (${((correct / EVAL_CASES.length) * 100).toFixed(1)}%)`
  );
  console.log(
    `  Top-2 Accuracy: ${top2Correct}/${EVAL_CASES.length} (${((top2Correct / EVAL_CASES.length) * 100).toFixed(1)}%)`
  );
  console.log(
    `  Macro Precision: ${((macroP / SHAPES.length) * 100).toFixed(1)}% | Macro Recall: ${(
      (macroR / SHAPES.length) *
      100
    ).toFixed(1)}% | Macro F1: ${((macroF1 / SHAPES.length) * 100).toFixed(1)}%`
  );
  console.log(`  Logged Failures (${failures.length}):`);
  for (const f of failures) console.log(`    - ${f}`);

  console.log("\n=== 2. RECOMMENDATION ENGINE & BEARD PAIRING TESTS ===");
  const withIds = SEED_STYLES.map((s) => ({ ...s, _id: s.slug }));
  const menStyles = withIds.filter((s) => s.category === "men_hair");
  const womenStyles = withIds.filter((s) => s.category === "women_hair");
  const beardStyles = withIds.filter((s) => s.category === "beard");

  const menRanked = rankStylesForProfile(
    menStyles as unknown as Parameters<typeof rankStylesForProfile>[0],
    {
      faceShape: "oval",
      hairTexture: "wavy",
      hairLength: "short",
      hairDensity: "medium",
      maintenanceLevel: "low",
      styleVibe: "modern",
    }
  );
  assert.equal(menRanked.length, 4);
  assert.ok(menRanked[0].matchScore >= menRanked[1].matchScore);
  console.log(`  PASS  Men's top pick: ${menRanked[0].style.name} (${menRanked[0].matchScore}%)`);

  const womenRanked = rankStylesForProfile(
    womenStyles as unknown as Parameters<typeof rankStylesForProfile>[0],
    {
      faceShape: "round",
      hairTexture: "wavy",
      hairLength: "medium",
      hairDensity: "medium",
      maintenanceLevel: "low",
      styleVibe: "modern",
    }
  );
  assert.equal(womenRanked.length, 4);
  console.log(`  PASS  Women's top pick: ${womenRanked[0].style.name} (${womenRanked[0].matchScore}%)`);

  const beardRanked = rankStylesForProfile(
    beardStyles as unknown as Parameters<typeof rankStylesForProfile>[0],
    {
      faceShape: "round",
      hairTexture: "wavy",
      hairLength: "short",
      hairDensity: "medium",
      maintenanceLevel: "low",
      styleVibe: "modern",
    },
    { limit: 3, selectedHairstylePairedBeardSlugs: menRanked[0].style.pairedBeardSlugs }
  );
  assert.equal(beardRanked.length, 3);
  console.log(`  PASS  Coordinated beard pick: ${beardRanked[0].style.name} (${beardRanked[0].matchScore}%)`);

  // Grounded LLM anti-hallucination schema test
  const schemaOk = GroundedExplanationsSchema.safeParse({
    explanations: [{ slug: "textured-crop-mid-fade", explanation: "Great fit for oval wavy hair." }],
  });
  assert.equal(schemaOk.success, true);
  console.log("  PASS  Grounded explanation Zod schema validated");

  // Try-on provider graceful disabled/unconfigured error (FLUX.2 Klein 4B — no deprecated SD 1.5)
  const provider = new CloudflareFlux2Klein4BProvider();
  if (!provider.isConfigured()) {
    await assert.rejects(
      () =>
        provider.generateEdit({
          imageBuffer: Buffer.from([1, 2, 3]),
          mimeType: "image/jpeg",
          prompt: "test",
        }),
      (err: unknown) =>
        err instanceof TryOnProviderError &&
        (err.code === "TRYON_DISABLED" || err.code === "TRYON_NOT_CONFIGURED")
    );
    console.log("  PASS  FLUX.2 Klein 4B provider fails gracefully (disabled by default when unconfigured)");
  }

  // Beard catalogue completeness & Zod schemas
  assert.ok(beardStyles.length >= 10, `Expected >= 10 beard styles, got ${beardStyles.length}`);
  assert.equal(MAX_UPLOAD_BYTES, 4 * 1024 * 1024);
  assert.equal(ContactSchema.safeParse({ name: "Ali", email: "ali@example.com", subject: "Help", message: "Testing contact form validation." }).success, true);
  assert.equal(ConsentSchema.safeParse({ processForAnalysis: true, storeImageForHistory: false }).success, true);
  assert.equal(
    BarberCardSchema.safeParse({
      hairstyleName: "Textured Crop",
      topStyle: "Point-cut",
      topLength: "2 inches",
      sideStyle: "Mid fade",
      fadeType: "#0 to #2",
      backStyle: "Tapered",
      stylingInstructions: "Apply matte clay to damp hair.",
    }).success,
    true
  );
  assert.equal(AdminStyleSchema.safeParse({ slug: "BAD SLUG!" }).success, false);
  console.log(`  PASS  Catalogue (${SEED_STYLES.length} styles, ${beardStyles.length} beards) & Zod schemas validated`);

  // Quality gate extreme angle & blur tests
  const badAngle = validateFaceQuality({
    faceCount: 1,
    yawDeg: 35,
    pitchDeg: 0,
    brightnessScore: 0.5,
    sharpnessScore: 80,
    imageWidth: 800,
    imageHeight: 800,
    faceBoxCoverage: 0.2,
  });
  assert.equal(badAngle.passed, false);
  const blurry = validateFaceQuality({
    faceCount: 1,
    yawDeg: 0,
    pitchDeg: 0,
    brightnessScore: 0.5,
    sharpnessScore: 8,
    imageWidth: 800,
    imageHeight: 800,
    faceBoxCoverage: 0.2,
  });
  assert.equal(blurry.passed, false);
  console.log("  PASS  Quality gate rejects extreme 35° face angle and blurry images");

  // v3.1 Accuracy checks: soft probability sum = 100%, borderline shape blending, and texture/density demotion
  const borderlineSample = estimateFaceShape(
    { lengthToWidth: 1.42, foreheadToJaw: 1.14, cheekboneToJaw: 1.26, chinAngleDeg: 102 },
    { yawDeg: 2, pitchDeg: 1, brightnessScore: 0.55 }
  );
  const pctSum = Object.values(borderlineSample.probabilitiesPct).reduce((a, b) => a + b, 0);
  assert.equal(pctSum, 100, "Soft face-shape probabilities must sum to 100%");

  const blendedRanked = rankStylesForProfile(
    menStyles as unknown as Parameters<typeof rankStylesForProfile>[0],
    {
      faceShape: "heart",
      secondaryFaceShape: "oval",
      faceConfidencePct: 62,
      secondaryConfidencePct: 38,
      hairTexture: "straight",
      hairLength: "short",
      hairDensity: "thin",
      maintenanceLevel: "low",
      styleVibe: "modern",
    },
    { limit: menStyles.length }
  );
  assert.equal(blendedRanked[0].blendedWithSecondary, true);
  // Curly/thick-oriented styles must be demoted below straight/thin-friendly low-maintenance cuts
  const curlyFringe = blendedRanked.find((r) => r.style.slug.includes("curly"));
  if (curlyFringe) {
    assert.ok(
      blendedRanked[0].matchScore >= curlyFringe.matchScore + 15,
      `Expected straight/thin top pick (${blendedRanked[0].matchScore}) to outscore curly mismatch (${curlyFringe.matchScore}) by >= 15 pts`
    );
  }
  console.log("  PASS  v3.1 Soft probability sum=100%, borderline blending & texture/density demotion verified");

  console.log("\n=== 3. STATIC SECURITY AUDIT ===");
  const scanDirs = ["app", "components", "lib"];
  const violations: string[] = [];
  function walk(dir: string) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) {
        const content = fs.readFileSync(full, "utf8");
        if (content.includes("NEXT_PUBLIC_GEMINI") || content.includes("NEXT_PUBLIC_CLOUDFLARE") || content.includes("NEXT_PUBLIC_MONGODB") || content.includes("NEXT_PUBLIC_CLOUDINARY_API_SECRET")) {
          violations.push(`Exposed secret env var in ${full}`);
        }
        if (content.includes("dangerouslySetInnerHTML")) {
          violations.push(`dangerouslySetInnerHTML usage in ${full}`);
        }
      }
    }
  }
  for (const d of scanDirs) walk(path.join(process.cwd(), d));
  assert.equal(violations.length, 0, violations.join("; "));
  console.log("  PASS  Zero NEXT_PUBLIC secret leaks and zero dangerouslySetInnerHTML usages found");
}

run().catch((err) => {
  console.error("QA Suite Failed:", err);
  process.exit(1);
});
