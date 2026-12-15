# Phase 3 — AI Pipeline Engineering Design

> **Target AI Depth:** **Level 3 — Engineered AI** (University Guide Section 12.1), implementing the mandatory **7-step safe AI pattern** across five cleanly separated subsystems: Computer Vision, Image Processing, Deterministic Recommendation Engine, Structured LLM Explanations, and Generative Virtual Try-On.

---

## 1. End-to-End 8-Stage Pipeline Flow

```mermaid
flowchart TD
    S1["1. Image Validation\n(Consent, MIME, <=5MB, Resize <=1280px)"] --> S2["2. Face Detection & Quality Gate\n(MediaPipe WASM: 1 face, pose <=15 deg, brightness)"]
    S2 -->|Fail| R1["Reject Early (Zero API Cost)\nShow Clear Retake Instructions"]
    S2 -->|Pass| S3["3. Landmark Extraction & Hair Mask\n(478 Face Landmarks + hair_segmenter.tflite)"]
    S3 --> S4["4. Face-Shape Estimation\n(Geometric Ratio Engine + Confidence Score)"]
    S4 --> S5["5. Hair & Beard Analysis\n(Gemini Flash Multimodal JSON + Zod Verify)"]
    S5 --> GATE{"Confidence < 0.60\nor User Review"}
    GATE --> CORR["Human-in-the-Loop Confirmation\nUser Confirms or Adjusts Attributes"]
    CORR --> S6["6. Recommendation Ranking\n(Weighted Multi-Factor Engine over Curated Catalogue)"]
    S6 --> S7["7. Structured Explanations & Barber Card\n(Grounded Gemini Flash JSON + Zod Verify)"]
    S7 -->|LLM Error| FB1["Deterministic Catalogue Explanation Fallback\n(Clearly Labeled)"]
    S7 --> S8["8. Virtual Try-On\n(Instant Colour Mask OR Cloudflare SD 1.5 Inpainting)"]
    S8 -->|API Timeout / 429| FB2["Friendly Retry Notice +\nCurated Style Reference Preview"]
```

---

## 2. Stage-by-Stage Technical Specification

### Stage 1 — Image Validation & Preparation
- **Checks:** Explicit user consent flag (`photoConsentAccepted === true`), allowed MIME types (`image/jpeg`, `image/png`, `image/webp`), file size `≤ 5 MB`, magic-byte header verification on the server.
- **Preparation:** Client resizes image to max `1280 px` wide (JPEG quality `0.85`) before uploading to Cloudinary and sending to AI endpoints.

### Stage 2 — Face Detection & Quality Gate (Client-Side MediaPipe WASM)
- Uses `@mediapipe/tasks-vision` `FaceLandmarker` (`numFaces: 2` to detect multi-face photos).
- **Hard Rejections (Zero Server Cost):**
  - `faceCount === 0`: *"No face detected. Please upload a clear, well-lit front-facing photo."*
  - `faceCount > 1`: *"Multiple faces detected. Please upload a photo with only yourself."*
  - `|yawDeg| > 18°` or `|pitchDeg| > 18°`: *"Your face is angled too far. Please look straight toward the camera."*
  - `brightnessScore < 0.20` or `> 0.92`: *"Lighting is too dark or overexposed for accurate analysis."*

### Stage 3 — Landmark Extraction & Hair Segmentation
- Extracts **478 3D facial landmarks** (key anatomical anchors: forehead hairline/glabella, left/right temples, left/right zygomatic cheekbones, left/right gonion jaw corners, and menton chin tip).
- Runs MediaPipe `ImageSegmenter` (`hair_segmenter.tflite`) to produce a binary/probability hair mask (`float32` confidence map) and computes `segmentationCoverage` (ratio of hair pixels to bounding head area).

### Stage 4 — Geometric Face-Shape Estimation (`lib/face-shape.ts`)
- Computes four normalized, scale-invariant ratios:
  - `lengthToWidth` ($L/W$): vertical face height divided by cheekbone width.
  - `foreheadToJaw` ($F/J$): forehead width divided by jaw width.
  - `cheekboneToJaw` ($C/J$): cheekbone width divided by jaw width.
  - `chinAngleDeg`: angular sharpness at the chin tip (distinguishes pointed `heart`/`diamond` from rounded `round` or broad `square`).
- Scores distance against calibrated reference profiles for **6 face shapes** (`oval`, `round`, `square`, `oblong`, `heart`, `diamond`) using a softmax-normalized similarity score to output:
  - `estimatedFaceShape` (Top-1)
  - `secondaryFaceShape` (Top-2)
  - `confidence` (`0.00–1.00`, penalized if `|yawDeg| > 10°` or if Top-1 and Top-2 margin is narrow).

### Stage 5 — Hair & Beard Characteristic Analysis (`POST /api/analysis/hair`)
- Sends the resized photo + `segmentationCoverage` to **Google Gemini Flash** (isolated in `lib/ai.ts`, versioned prompt in `lib/prompts.ts`, `max_tokens: 400`).
- **Zod Verification Schema:**
  ```ts
  const HairAnalysisOutputSchema = z.object({
    hairTexture: z.enum(["straight", "wavy", "curly", "coily"]),
    hairLength: z.enum(["short", "medium", "long"]),
    hairDensity: z.enum(["thin", "medium", "thick"]),
    currentColor: z.string().min(2).max(40),
    beardPresence: z.boolean(),
    beardLength: z.enum(["none", "stubble", "short", "medium", "full"]),
    confidence: z.number().min(0).max(1),
    uncertaintyNote: z.string().max(200).optional(),
  });
  ```
- **Confidence Check & Human-in-the-Loop Correction:**
  - If `face.confidence < 0.60` OR `hair.confidence < 0.60`, the UI highlights an amber uncertainty notice.
  - Even when confidence is high, users pass through a quick **Confirm / Adjust** step before ranking so face shape alone—or an uncertain photo—never locks them into bad recommendations.

### Stage 6 — Weighted Multi-Factor Recommendation Engine (`lib/recommender.ts`)
- Pure deterministic TypeScript running in Node.js over the curated MongoDB `styles` catalogue.
- **Explicit Multi-Factor Scoring Formula (0–100 points):**
  - Face shape compatibility: **30%**
  - Hair texture compatibility: **25%**
  - Hair length & density feasibility: **20%**
  - User maintenance-level match: **15%**
  - User style-vibe / beard-pairing match: **10%**
- Returns the top **4 hairstyles** (and for men's profiles, top **3 beard styles** with explicit compatibility links to the top hairstyles).

### Stage 7 — Grounded Natural-Language Explanations & Barber Reference Card
- Sends the confirmed user profile + exact top-ranked catalogue items (including their structured `barberSpec`) to Gemini Flash (`max_tokens: 700`).
- System prompt strictly instructs the model to **only explain the provided styles** (preventing invented hairstyles) and output strict JSON validated by Zod (`explanations[]` + tailored `barberCard` notes).
- **Fallback Mode:** If Gemini fails JSON parsing twice, times out, or hits free-tier quota (`429`), the endpoint automatically constructs clean, deterministic explanations from the weighted `scoreBreakdown` and curated `barberSpec`, tagging `explanationSource: "deterministic_fallback"` in the UI and database.

### Stage 8 — Virtual Try-On (Zero-Budget Hybrid)
1. **Hair Colour Try-On (Instant, 100% Free, High Identity Preservation):**
   - Applies target colour tint (`HSL` / `Lab` blend preserving original hair luminance and highlights) strictly inside the feathered MediaPipe hair segmentation mask on an HTML5 Canvas.
2. **Hairstyle & Beard Virtual Try-On (Masked Generative Inpainting):**
   - Computes a dilated editable mask covering **only** the hair region (for hairstyle try-on) or lower-jaw/chin region (for beard try-on), **explicitly excluding eyes, eyebrows, nose, and upper cheeks** to preserve identity as much as technically feasible.
   - Resizes image + mask to `512×512` and calls **Cloudflare Workers AI** (`@cf/runwayml/stable-diffusion-v1-5-inpainting`, `num_steps: 20`, Zero Data Retention) via `lib/ai.ts`.
   - Uploads resulting preview to Cloudinary, stores latency + metadata in `tryon_jobs`, and renders an interactive **Before / After Slider** with an explicit *"AI Simulation Preview — actual salon results may vary"* notice.
   - **Fallback:** If Cloudflare returns `429` / `4006` (daily 10,000-neuron cap) or times out, returns a safe error message and preserves access to the instant hair-colour try-on and curated style reference image.
