# StyleSense AI — AI Pipeline & Evaluation Report

---

## 1. End-to-End 7-Step AI Pipeline (Stage 6 Compliance)

StyleSense AI implements the full 7-step engineered pipeline rather than a raw prompt wrapper:

1. **Input:** User attaches or captures a front-facing portrait alongside explicit opt-in granular consent (`processForAnalysis` required; `storeImageForHistory` optional and `false` by default).
2. **Validate:** Browser validates file MIME type (`image/jpeg`, `image/png`, `image/webp`) and size (`<= 4 MB`), runs MediaPipe BlazeFace/Landmarker quality gates (`faceCount === 1`, yaw/pitch head pose limits, brightness, Laplacian sharpness, resolution `>= 256×256`), while backend routes verify Auth.js sessions, persistent MongoDB rate limits, `ConsentRecord` ownership, magic bytes (`JPG/PNG/WebP`), and server-side Zod schemas on every incoming ratio/trait payload.
3. **Prepare:** Browser canvas re-encodes portraits (`<= 1280px` width, `0.86` JPEG quality) to prevent `413` body-size failures and strip EXIF/GPS metadata. On `/api/recommendations`, the server enriches recommendation payloads with user styling preferences, user-confirmed hair/beard attributes, and `historySummary` (up to 5 recent `AnalysisSession` confirmed shapes and top styles).
4. **AI Model (`lib/ai.ts` & `lib/mediapipe-client.ts`):**
   - **On-Device Computer Vision (Apache 2.0):** `@mediapipe/tasks-vision` Face Landmarker (478 landmarks) + Hair Segmenter (`hair_segmenter.tflite`, cached per image for instant colour tint previews).
   - **Geometric Proportion & 5-Factor Ranker (`lib/face-shape.ts`, `lib/recommender.ts`):** Deterministic, transparent proportion ratios and weighted scoring (Face 30%, Texture 25%, Length & Density 20%, Maintenance 15%, Style Vibe 10%).
   - **Provider-Agnostic LLM Layer (`lib/ai.ts`):** All external LLM API logic is isolated in `lib/ai.ts`, using versioned prompts from `lib/prompts.ts` with strict `EXPLANATION_MAX_TOKENS = 650` and timeout guards (`12s`). Customer photos are never transmitted to Gemini Free Tier.
5. **Verify:**
   - Low facial landmark confidence (`< 0.60`) displays an explicit **"Retake or Upload a Clearer Photo"** prompt and human-in-the-loop trait confirmation gate.
   - `GroundedExplanationsSchema.safeParse(...)` checks LLM JSON outputs against an exact `allowedSlugs` allowlist so the LLM can **never invent unavailable hairstyles**. On malformed JSON or schema failure, `lib/ai.ts` executes **1 automatic strict JSON retry** before cleanly falling back to deterministic multi-factor explanations (`null`).
6. **Store:** MongoDB persists `FaceAnalysis`, `HairAnalysis`, `Recommendation` (`explanationSource`, `modelVersion`, timestamp), and `BarberCard` documents scoped by `userId`.
7. **Present:** Styled results interface with 5-factor breakdowns, side-by-side Compare modal, print-isolated Barber Reference Cards, draggable Hair-Colour Try-On slider, and a persisted `"Was this accurate?"` feedback widget (`POST` & `GET /api/analysis/[id]/feedback`).

---

## 2. Level 3 AI Depth Justification

| Level 3 Criterion | StyleSense AI Implementation |
|---|---|
| **Multi-Step Chain** | Image Quality Gate -> 478-Landmark Extraction -> Geometric Ratio Estimator -> User Trait Confirmation -> 5-Factor Catalogue Ranker -> Grounded Explanation Generator. |
| **Combining Specialized Models + LLM** | Combines specialized on-device CV models (MediaPipe Face Landmarker & Hair Segmenter) with deterministic proportion math and optional structured LLM phrasing. |
| **History-Aware Context** | `/api/recommendations` queries recent user `AnalysisSession` records (`historySummary`) so grounded explanations can reference continuity or contrast cleanly. |
| **Strict Schema & Slug Grounding** | `GroundedExplanationsSchema` + `allowedSlugs` prevents hallucinated style names; 1 automatic retry + deterministic fallback prevents broken responses. |
| **User Feedback Loop** | `FeedbackWidget` writes & reloads session accuracy verdicts (`wasAccurate`, `comment`) to MongoDB, powering live Dashboard accuracy analytics (`/api/stats`). |

---

## 3. Prompt Design & Versioning (`lib/prompts.ts`)

Prompts are tracked as versioned source code with explicit **Role**, **Task**, **Strict Rules**, **JSON Schema**, and **Max-Token Caps**:

- `HAIR_BEARD_PROMPT_VERSION = "hair-beard-v1.0"` (`HAIR_BEARD_MAX_TOKENS = 450`): Unused for customer photos by privacy policy (documented schema baseline + unit-tested in `npm run test:ai-vision`).
- `EXPLANATION_PROMPT_VERSION = "rec-explain-v1.1"` (`EXPLANATION_MAX_TOKENS = 650`):
  - **v1.0 -> v1.1 Change:** Added Rule #4 (`historySummary` continuity awareness) and stricter non-markdown JSON output constraints paired with `lib/ai.ts`'s 1-time malformed JSON retry.

---

## 4. Quantitative Benchmark Evaluation (`npm run test:qa`)

> **Transparency Note:** The 30-case benchmark below (`scripts/run-qa-evaluation.ts`) is a **manually constructed geometric test fixture** (`EV-01`..`EV-30`) used for regression testing the deterministic face-shape classifier and recommender contracts. It does **not** represent real-photo demographic accuracy.

### 4.1 30-Case Geometric Face-Shape Fixture Results
- **Top-1 Accuracy:** **22 / 30 (73.3%)**
- **Top-2 Accuracy:** **27 / 30 (90.0%)**
- **Macro Precision:** **85.0%** | **Macro Recall:** **73.3%** | **Macro F1:** **78.5%**

| Face Shape | Precision | Recall | F1 Score |
|---|---:|---:|---:|
| Oval | 75.0% | 60.0% | 66.7% |
| Round | 60.0% | 60.0% | 60.0% |
| Square | 75.0% | 60.0% | 66.7% |
| Oblong | 100.0% | 80.0% | 88.9% |
| Heart | 100.0% | 80.0% | 88.9% |
| Diamond | 100.0% | 100.0% | 100.0% |

### 4.2 Logged Failure Cases (8 / 30) & Improvements Implemented
| Case ID | Condition | Expected | Actual | Heuristic Quality | Analysis & Implemented Safeguard |
|---|---|---|---|---:|---|
| `EV-04` | Borderline long proportions | `oval` | `inconclusive` (top-2 `oval`) | `0.64` | Near-threshold ratio ambiguity intentionally triggers `inconclusive` rather than overconfident mislabeling. |
| `EV-05` | Heavy beard jaw noise | `oval` | `round` (top-2 `square`) | `0.70` | Full beards widen apparent lower-jaw landmarks (`cheekboneToJaw`); User Correction Gate exposes beard/shape override. |
| `EV-08` | Bright studio lighting | `round` | `inconclusive` (top-2 `square`) | `0.68` | Overexposure lowers quality check; `< 0.60` triggers explicit retake CTA, while borderline cases preserve Top-2 similarity. |
| `EV-09` | Borderline square jaw | `round` | `square` (top-2 `round`) | `0.90` | Soft chin angle boundaries between Round and Square; surface secondary similarity in `/analyze/[id]`. |
| `EV-14` | Full beard | `square` | `inconclusive` (top-2 `round`) | `0.66` | Facial hair occlusion drops classification certainty cleanly to `inconclusive`. |
| `EV-15` | Borderline round | `square` | `round` (top-2 `square`) | `0.90` | Boundary jaw-to-cheek ratio handled via user confirmation. |
| `EV-20` | Borderline oval (bangs) | `oblong` | `oval` (top-2 `oblong`) | `0.89` | Forehead landmark occlusion from bangs shifts `lengthToWidth` lower. |
| `EV-25` | Borderline diamond | `heart` | `inconclusive` (top-2 `heart`) | `0.63` | Closely matched cheekbone-to-forehead geometry between Diamond and Heart. |

### 4.3 Recommender & Safety Contract Checks (`scripts/run-qa-evaluation.ts`)
- Men's profile top match verified (`French Crop with Low Taper`, 97%).
- Women's profile top match verified (`Soft Layered Lob (Long Bob)`, 97%).
- Coordinated beard match verified (`Designer Heavy Stubble`, 100%).
- `GroundedExplanationsSchema` validation verified (`ALLOWED_SLUGS` enforcement).
- `CloudflareFlux2Klein4BProvider` verified disabled by default (`ENABLE_EXPERIMENTAL_FLUX2_TRYON=false`).
- Full 27-style curated catalogue (16 hairstyles + 11 beards) validated against Zod schemas.

---

## 5. Live Real-Portrait Validation (Single Exploratory Case)

Tested privately in Ephemeral Mode (`storeImageForHistory: false`) on Vercel Preview (`39b7083`) using a consent-provided `960×1280` front-facing portrait (never stored in MongoDB, Cloudinary, or Git):

- **Observed Extraction:** `Diamond` (`Secondary: Heart`, 80% heuristic quality), ratios `lengthToWidth = 1.266`, `foreheadToJaw = 0.952`, `cheekboneToJaw = 1.259`, `chinAngleDeg = 103°`, `segmentationCoverage = 0.10`, end-to-end client CV + upload + analysis in `11,582 ms`.
- **Real-World Improvements Resulting from Validation:**
  1. Cached MediaPipe Hair Segmenter confidence masks per `sourceUrl` (`maskCacheRef`), eliminating repeated WASM/model network fetches on swatch changes.
  2. Added `smoothstep(0.52, 0.84, prob)` feathering + warm-skin transition attenuation (`looksWarmSkin`) to prevent forehead bang/temple edge bleed.
  3. Added gentle luminance lift for dark hair (`Honey Blonde` / `Copper Auburn`) so lighter shades read as warm tonal tints rather than muddy grey.
  4. Updated `BeforeAfterSlider` to preserve natural image aspect ratios (`object-contain`) and added direct pointer drag across the portrait frame.
