# StyleSense AI — AI & Computer Vision Evaluation

## 1. Manually Constructed 30-Case Geometric Test Fixture (NOT Real-Photo Accuracy)

> **Important Academic Honesty Notice:** The 30 test cases in `scripts/run-qa-evaluation.ts` are a **manually constructed geometric test fixture** of synthetic facial ratios (5 variations per face shape: ideal frontal, slight tilt, dim/bright lighting, borderline proportion shift, and beard/bangs jaw noise). These numbers verify deterministic geometric algorithm behavior—they do **NOT** represent real-world photograph accuracy.

### Latest Verified Run (`npm run test:qa`)
- **Top-1 Exact Match:** `22/30 (73.3%)`
- **Top-2 Match:** `27/30 (90.0%)`
- **Macro Precision:** `85.0%` | **Macro Recall:** `73.3%` | **Macro F1:** `78.5%`
- **Honest `inconclusive` Abstentions (4 borderline cases):** `EV-04` (borderline long), `EV-08` (bright studio), `EV-14` (full beard), `EV-25` (borderline diamond) — prompting manual user confirmation instead of forcing a brittle label.
- **BUG-04 Resolution:** Heuristic analysis quality for noisy heavy-beard case `EV-05` was reduced from an overconfident `0.92` to `0.70`. The `0.00–1.00` output is explicitly labelled as a **heuristic analysis-quality indicator**, not a statistically calibrated probability.

## 2. Hair & Beard Analysis Honesty
- MediaPipe `hair_segmenter.tflite` is used strictly to observe the visible hair region (`cvObservations.hairMaskCoverageRatio`), **never** to infer `short`/`medium`/`long` hair length.
- Unknown hair texture, length, and density remain `"unknown"` (never defaulted to `"wavy"` or `"medium"`), and receive neutral midpoint scores in `lib/recommender.ts`.
- Beard presence is **not** detected by computer vision (`cvObservations.beardDetectedByVision: false`) and is never inferred from grooming preferences; it remains `"unknown"` until user-confirmed.

## 3. Virtual Try-On Evaluation Status
- **Browser Hair-Colour Preview:** Active locally via MediaPipe hair mask + Canvas tinting (zero API cost; explicitly labelled as colour recolouring ≠ haircut transformation).
- **Experimental Generative Try-On (`CloudflareFlux2Klein4BProvider`):** Disabled by default (`ENABLE_EXPERIMENTAL_FLUX2_TRYON=false`). Deprecated SD 1.5 inpainting has been removed. Aspect ratio is preserved (`<= 512px`, multiples of 16) rather than stretched into a square.
