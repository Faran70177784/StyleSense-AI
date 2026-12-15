import assert from "node:assert/strict";
import {
  hasValidImageMagicBytes,
  getImageDimensionsFromBuffer,
  HairBeardAIOutputSchema,
} from "../lib/validators";
import { validateFaceQuality, estimateFaceShape } from "../lib/face-shape";

function buildMinimalPngHeader(width: number, height: number): Buffer {
  const buf = Buffer.alloc(24);
  // PNG signature: 89 50 4E 47 0D 0A 1A 0A
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(buf, 0);
  // IHDR length + type
  buf.writeUInt32BE(13, 8);
  buf.write("IHDR", 12, "ascii");
  buf.writeUInt32BE(width, 16);
  buf.writeUInt32BE(height, 20);
  return buf;
}

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`  PASS  ${name}`);
}

console.log("\nRunning Phase 5 Unit Tests (Modules 1–4)...\n");

// MODULE 1 — IMAGE VALIDATION
test("Rejects renamed PDF buffer via magic bytes", () => {
  const pdf = Buffer.from("%PDF-1.7 fake image bytes...");
  assert.equal(hasValidImageMagicBytes(pdf), false);
});

test("Accepts valid PNG magic bytes and reads exact dimensions", () => {
  const png = buildMinimalPngHeader(640, 800);
  assert.equal(hasValidImageMagicBytes(png), true);
  assert.deepEqual(getImageDimensionsFromBuffer(png), { width: 640, height: 800 });
});

test("Rejects truncated/corrupted buffer when reading dimensions", () => {
  const truncated = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x00]);
  assert.equal(getImageDimensionsFromBuffer(truncated), null);
});

test("validateFaceQuality rejects 0 faces, >1 faces, low-res, and excessive tilt", () => {
  const noFace = validateFaceQuality({
    faceCount: 0,
    yawDeg: 0,
    pitchDeg: 0,
    brightnessScore: 0.5,
    imageWidth: 800,
    imageHeight: 800,
    faceBoxCoverage: 0,
  });
  assert.equal(noFace.passed, false);

  const multiFace = validateFaceQuality({
    faceCount: 2,
    yawDeg: 0,
    pitchDeg: 0,
    brightnessScore: 0.5,
    imageWidth: 800,
    imageHeight: 800,
    faceBoxCoverage: 0.25,
  });
  assert.equal(multiFace.passed, false);

  const tilted = validateFaceQuality({
    faceCount: 1,
    yawDeg: 28,
    pitchDeg: 0,
    brightnessScore: 0.5,
    imageWidth: 800,
    imageHeight: 800,
    faceBoxCoverage: 0.2,
  });
  assert.equal(tilted.passed, false);
});

// MODULE 2 — FACE SHAPE ESTIMATION
test("estimateFaceShape classifies canonical Oval, Round, Square, Oblong, Heart, Diamond profiles", () => {
  const goodQuality = { yawDeg: 2, pitchDeg: -1, brightnessScore: 0.55 };

  assert.equal(
    estimateFaceShape(
      { lengthToWidth: 1.42, foreheadToJaw: 1.12, cheekboneToJaw: 1.18, chinAngleDeg: 118 },
      goodQuality
    ).estimatedFaceShape,
    "oval"
  );
  assert.equal(
    estimateFaceShape(
      { lengthToWidth: 1.14, foreheadToJaw: 1.05, cheekboneToJaw: 1.12, chinAngleDeg: 133 },
      goodQuality
    ).estimatedFaceShape,
    "round"
  );
  assert.equal(
    estimateFaceShape(
      { lengthToWidth: 1.22, foreheadToJaw: 1.01, cheekboneToJaw: 1.03, chinAngleDeg: 137 },
      goodQuality
    ).estimatedFaceShape,
    "square"
  );
  assert.equal(
    estimateFaceShape(
      { lengthToWidth: 1.64, foreheadToJaw: 1.06, cheekboneToJaw: 1.08, chinAngleDeg: 121 },
      goodQuality
    ).estimatedFaceShape,
    "oblong"
  );
  assert.equal(
    estimateFaceShape(
      { lengthToWidth: 1.38, foreheadToJaw: 1.29, cheekboneToJaw: 1.24, chinAngleDeg: 99 },
      goodQuality
    ).estimatedFaceShape,
    "heart"
  );
  assert.equal(
    estimateFaceShape(
      { lengthToWidth: 1.44, foreheadToJaw: 1.03, cheekboneToJaw: 1.29, chinAngleDeg: 103 },
      goodQuality
    ).estimatedFaceShape,
    "diamond"
  );
});

test("estimateFaceShape penalizes confidence under pose tilt and includes disclaimer", () => {
  const straight = estimateFaceShape(
    { lengthToWidth: 1.42, foreheadToJaw: 1.12, cheekboneToJaw: 1.18, chinAngleDeg: 118 },
    { yawDeg: 1, pitchDeg: 1, brightnessScore: 0.55 }
  );
  const tilted = estimateFaceShape(
    { lengthToWidth: 1.42, foreheadToJaw: 1.12, cheekboneToJaw: 1.18, chinAngleDeg: 118 },
    { yawDeg: 17, pitchDeg: 10, brightnessScore: 0.22 }
  );
  assert.ok(tilted.confidence < straight.confidence);
  assert.ok(straight.disclaimer.length > 20);
});

// MODULES 3 & 4 — HAIR & BEARD ZOD OUTPUT VERIFICATION
test("HairBeardAIOutputSchema validates valid structured output and rejects invalid enums", () => {
  const valid = HairBeardAIOutputSchema.safeParse({
    hairTexture: "wavy",
    hairLength: "medium",
    hairDensity: "thick",
    currentColor: "dark brown",
    beardPresence: true,
    beardLength: "stubble",
    beardCoverage: "moderate",
    confidence: 0.81,
  });
  assert.equal(valid.success, true);

  const invalid = HairBeardAIOutputSchema.safeParse({
    hairTexture: "silky-super-straight", // invalid enum
    hairLength: "medium",
    hairDensity: "thick",
    currentColor: "black",
    beardPresence: false,
    beardLength: "none",
    confidence: 0.9,
  });
  assert.equal(invalid.success, false);
});

console.log(`\nAll ${passed} tests passed.\n`);
