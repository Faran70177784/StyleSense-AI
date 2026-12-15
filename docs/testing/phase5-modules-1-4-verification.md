# Phase 5 — AI Modules 1–4 Verification Notes

## Modules Implemented
1. **Module 1 — Image Validation (`lib/validators.ts`, `app/api/uploads/route.ts`, `lib/face-shape.ts`):**
   - Validates MIME type (`JPG`, `PNG`, `WebP`), size (`≤ 5 MB`), magic-byte headers, corrupted/truncated file detection, minimum image dimensions (`≥ 256×256` parsed directly from PNG/JPEG/WebP headers), face count (`=== 1`), face bounding-box coverage (`≥ 4%`), head pose (`|yaw| ≤ 18°`, `|pitch| ≤ 18°`), and lighting brightness (`0.18–0.93`).
2. **Module 2 — Face Analysis (`lib/mediapipe-client.ts`, `lib/face-shape.ts`, `app/api/analysis/face/route.ts`):**
   - Uses Google MediaPipe Face Landmarker (`@mediapipe/tasks-vision`, Apache 2.0, WASM) to extract bounding box, 478 facial landmarks, and head-pose matrix.
   - Computes 4 scale-invariant anatomical ratios (`lengthToWidth`, `foreheadToJaw`, `cheekboneToJaw`, `chinAngleDeg`) and estimates face shape (`oval`, `round`, `square`, `oblong`, `heart`, `diamond`) with runner-up shape, pose/lighting-calibrated confidence, and an explicit non-universal disclaimer.
3. **Module 3 — Hair Analysis (`lib/mediapipe-client.ts`, `lib/ai.ts`, `lib/prompts.ts`, `app/api/analysis/hair/route.ts`):**
   - Runs MediaPipe Image Segmenter (`hair_segmenter.tflite`, Apache 2.0) to extract hair-region coverage, then calls Google Gemini Flash strictly on the Node.js backend with Zod JSON verification, 1 automatic stricter retry, per-user daily quota enforcement (`10/day`), and graceful error handling.
4. **Module 4 — Beard Analysis & User Correction Gate (`lib/prompts.ts`, `lib/validators.ts`, `app/(protected)/analyze/[id]/page.tsx`):**
   - Strictly separates `beardPresence` (`true/false`) from `beardLength` (`none/stubble/short/medium/full`) and `beardCoverage` (`none/patchy/moderate/full`).
   - Provides a full human-in-the-loop review & correction UI (`/analyze/[id]`) whenever confidence `< 0.60` or if Gemini is unavailable (no mock AI output is ever shown).

## Automated Unit Tests (`npm run test:ai-vision`)
- **7 / 7** unit tests passed (`scripts/test-ai-modules-1-4.ts`): magic bytes, PNG dimension header parsing, corrupted buffer rejection, face quality rejection gates, all 6 canonical face-shape profiles, pose-tilt confidence penalty, and Hair/Beard Zod schema validation.
