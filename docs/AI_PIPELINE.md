# StyleSense AI — AI & Computer Vision Pipeline

## 1. Pipeline Stages

1. **Image Validation & Privacy Pre-Processing (`analyze/page.tsx`, `api/uploads/route.ts`):**
   - Client checks MIME (`image/jpeg`, `image/png`, `image/webp`) and 4 MB cap; canvas re-encoding resizes to `<= 1280px` and strips EXIF/GPS metadata.
   - Server independently verifies magic bytes, header dimensions (`>= 256×256`), and 4 MB limit.
2. **Browser-Side Computer Vision (`lib/mediapipe-client.ts`):**
   - `@mediapipe/tasks-vision` (Apache 2.0) runs `FaceLandmarker` (478 landmarks + 4×4 head pose matrix) and `ImageSegmenter` (`hair_segmenter.tflite`) locally in WebAssembly.
   - Computes brightness score and 4-neighbor Laplacian variance (`sharpnessScore`) to reject blurry or poorly lit photos.
3. **Server-Side Quality Gate & Geometric Face-Shape Estimation (`lib/face-shape.ts`):**
   - Treats client measurements as untrusted; validates bounds with Zod.
   - Computes weighted Euclidean distance to 6 canonical geometric profiles (`oval`, `round`, `square`, `oblong`, `heart`, `diamond`) using length-to-width, forehead-to-jaw, cheekbone-to-jaw, and chin angle.
   - Outputs a **heuristic analysis-quality score (0.00–1.00)** (explicitly NOT a statistically calibrated probability) with factor breakdown (`faceVisibility`, `headPose`, `lighting`, `sharpness`, `proportionReliability`).
   - Returns `"inconclusive"` when quality `< 0.42` or top-1/top-2 margin `< 0.04`, prompting manual user selection.
4. **Hair & Beard Characteristic Profile (`app/api/analysis/hair/route.ts`):**
   - Combines MediaPipe `segmentationCoverage` with user onboarding preferences.
   - Clearly separates detected coverage from user-confirmed traits (texture, density, beard growth) and **never** transmits user photographs to Gemini Free Tier.
5. **Transparent 5-Factor Weighted Recommendation Engine (`lib/recommender.ts`):**
   - Deterministic rule-based scoring (NOT a trained ML model):
     - Face compatibility: **30%**
     - Hair texture compatibility: **25%**
     - Length & density compatibility: **20%**
     - Maintenance preference: **15%**
     - Style vibe & grooming preference: **10%**
6. **Optional Grounded Text Explanations (`lib/ai.ts`):**
   - When `GEMINI_API_KEY` is configured, sends ONLY non-identifying text attributes + pre-ranked catalogue slugs to Gemini, validates JSON with Zod, filters against `allowedSlugs` to prevent hallucinated styles, and falls back to deterministic explanations on any failure.
7. **Provider-Independent Virtual Try-On (`lib/tryon-provider.ts`):**
   - **Active Browser Mode:** MediaPipe hair mask + luminance-preserving Canvas tinting (instant, zero API quota, clearly labelled as colour recolouring ≠ haircut transformation).
   - **Experimental Generative Mode:** `CloudflareFlux2Klein4BProvider` (`@cf/black-forest-labs/flux-2-klein-4b`, `multipart/form-data`, `input_image_0 <= 512×512`, no binary-mask inpainting claims), disabled by default unless `ENABLE_EXPERIMENTAL_FLUX2_TRYON=true`. Deprecated SD 1.5 inpainting has been removed.
