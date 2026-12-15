# StyleSense AI — Technical Research Validation Audit (Final Corrected Edition)

> **Audit Policy:** Every claim below is verified against official primary sources. Every technology is evaluated as a **candidate** — no technology is treated as an approved production dependency until the project owner approves the architecture. Never send real customer photographs through any service without first reviewing its data-use terms; use synthetic or explicitly consented test photographs during development.

---

## 1. Vercel Hobby — Privacy, AI Training & Commercial Restrictions

- **Official Sources:** https://vercel.com/docs/limits · https://vercel.com/legal/terms
- **Verified Facts:**
  1. **Strict Non-Commercial Restriction:** Vercel's **Hobby plan is strictly restricted to non-commercial, personal use only**. Commercial deployments (ads, payments, business apps) violate Hobby terms and require **Vercel Pro (\$20+/month)** or Enterprise.
  2. **AI Model Training Terms (2026 Terms of Service):**
     - **Hobby & Trial Pro accounts are OPTED IN BY DEFAULT** for AI model training (ingesting code, agent chats, build/deployment telemetry, errors, and aggregate traffic stats, which Vercel may use internally or share with third-party AI providers).
     - **Paid Pro and Enterprise accounts are OPTED OUT BY DEFAULT.**
     - Hobby users **can and must opt out** via **Vercel Dashboard → Team Settings → Data Preferences → Toggle OFF "AI Model Training"**.
     - Although Vercel states PII, environment variables, and API keys are intended to be anonymized/redacted, relying on default Hobby terms is inappropriate for handling real customer photographs.
  3. **Request Body Limit:** Serverless and Edge Functions cap request payloads at **4.5 MB** (`413: FUNCTION_PAYLOAD_TOO_LARGE`) on Hobby (and default Pro).
- **Implications for Uploaded User Photographs:**
  - Opt out of Vercel AI Model Training immediately on the Hobby account.
  - Use **only synthetic or explicitly consented test photographs** during academic development.
  - Enforce client-side compression (`≤ 1280 px`) and a server payload cap `≤ 4 MB` (or direct signed browser-to-Cloudinary uploads) so uploads never hit the 4.5 MB limit.
  - **Commercial Launch Requirement:** Evaluate production hosting (Vercel Pro vs. dedicated cloud/container hosting with DPA) before any commercial launch.

---

## 2. Google Gemini API — Privacy, Free vs. Paid & Capability Separation

- **Official Sources:** https://ai.google.dev/gemini-api/docs/pricing · https://ai.google.dev/gemini-api/docs/rate-limits · https://ai.google.dev/gemini-api/terms
- **Verified Facts:**

| Dimension | Gemini API Free Tier | Gemini API Paid Tier (Billing Linked) |
| :--- | :--- | :--- |
| **Data Usage / Training** | **Google may use API inputs & outputs (prompts and uploaded images) to improve and train its products.** | **Inputs and outputs are NOT used to train Google's models.** |
| **Image Input (Multimodal → JSON)** | **Supported** on select Flash models (rate-limited by per-project RPM/RPD). | **Supported** with higher RPM/TPM limits. |
| **Native Image Generation / Editing** | **NOT available** (`limit: 0` / HTTP 429 on Imagen / Nano Banana / flash-image models). | **Available** (~US\$0.0336 per 1K image; scales for 2K/4K). |

- **Architectural Rules Enforced by This Audit:**
  1. **Never make Gemini Free a mandatory dependency for processing real customer photographs.** Core face analysis (MediaPipe WASM) and recommendation ranking (deterministic Node.js engine) must work **without** sending customer photos to Gemini Free Tier, with manual hair/beard confirmation always available.
  2. **Keep AI Explanations Strictly Separate from Image Generation:** Gemini (text/JSON explanations grounded in curated catalogue data) lives in a separate explanation module from any virtual try-on image-editing provider.
  3. **Commercial Requirement:** Upgrade to Gemini Paid Tier (or an alternative zero-retention LLM provider) before processing real customer data commercially.

---

## 3. Cloudflare Workers AI — FLUX.2 Exact API Specification Audit

- **Official Sources:** https://developers.cloudflare.com/workers-ai/platform/pricing/ · https://developers.cloudflare.com/workers-ai/models/flux-2-klein-4b/ · https://developers.cloudflare.com/workers-ai/models/flux-2-klein-9b/ · https://developers.cloudflare.com/workers-ai/models/flux-2-dev/ · https://developers.cloudflare.com/workers-ai/models/stable-diffusion-v1-5-inpainting/
- **Legacy Model Status:** `@cf/runwayml/stable-diffusion-v1-5-inpainting` is **officially marked DEPRECATED (late Nov 2026)** and suffers from identity drift, beard bleeding, and hair boundary seams → **`Not Recommended`**.

### Verified FLUX.2 Model Comparison on Cloudflare Workers AI

| Specification | `flux-2-klein-4b` | `flux-2-klein-9b` | `flux-2-dev` |
| :--- | :--- | :--- | :--- |
| **Model ID** | `@cf/black-forest-labs/flux-2-klein-4b` | `@cf/black-forest-labs/flux-2-klein-9b` | `@cf/black-forest-labs/flux-2-dev` |
| **Image Input Support** | **Yes** — up to 4 images (`input_image_0`..`input_image_3`) | **Yes** — multi-reference image input | **Yes** — up to 4 images (`input_image_0`..`input_image_3`) |
| **Image Editing Support** | **Yes** — prompt-guided multi-reference editing | **Yes** — prompt-guided multi-reference editing | **Yes** — prompt-guided multi-reference editing |
| **Binary Mask Input / Masked Inpainting** | **NOT confirmed** in official Cloudflare Workers AI API schema | **NOT confirmed** in official Cloudflare Workers AI API schema | **NOT confirmed** in official Cloudflare Workers AI API schema |
| **Request / Output Format** | **`multipart/form-data`** required (not JSON) | **`multipart/form-data`** required | **`multipart/form-data`** required |
| **Image Size Restrictions** | Input images (`input_image_N`) must be **strictly `< 512×512` px** | Input size constraints apply per Workers AI spec | Input images (`input_image_N`) must be **strictly `< 512×512` px** |
| **Pricing (Neurons / USD)** | **5.37 Neurons** (\$0.000059) / `512×512` input tile; **26.05 Neurons** (\$0.000287) / `512×512` output tile | **1,363.64 Neurons** (\$0.015) first MP (`1024×1024`); **181.82 Neurons** (\$0.002) per subsequent/input MP | **18.75 Neurons** (\$0.00021) / input tile *per step*; **37.50 Neurons** (\$0.00041) / output tile *per step* |
| **Free-Tier Availability** | Shared **10,000 Neurons/day** free pool (resets 00:00 UTC) | Shared **10,000 Neurons/day** (~6–7 edits/day max on free pool) | Shared **10,000 Neurons/day** (25-step 1MP edit burns ~4,000+ Neurons → ~2 edits/day) |
| **Upstream Model License** | **Apache 2.0** (commercial-friendly) | **FLUX Non-Commercial License** (commercial requires BFL agreement) | **FLUX Non-Commercial License** (commercial requires BFL agreement) |
| **Privacy / Retention** | Cloudflare Workers AI **Zero Data Retention** | Cloudflare Workers AI **Zero Data Retention** | Cloudflare Workers AI **Zero Data Retention** |
| **Audit Classification** | **Requires Further Testing (Experimental)** | **Not Recommended** *(commercial license restriction)* | **Not Recommended** *(non-commercial + high Neuron burn)* |

- **CRITICAL ACCURACY CORRECTION:** None of the Cloudflare Workers AI FLUX.2 endpoints may be described as supporting **masked pixel inpainting** unless official API documentation explicitly confirms a `mask` parameter. They perform **multi-reference prompt-guided image editing** via `multipart/form-data` with `< 512×512` inputs.
- **Experimental Status:** `flux-2-klein-4b` is the most promising zero-budget commercial-license candidate (Apache 2.0, low Neuron cost, Zero Data Retention), but remains strictly **Experimental / Requires Further Testing** until an actual hairstyle and beard identity-preservation benchmark is run on real consented portraits!

---

## 4. MediaPipe Validation (Separated by Component)

- **Official Source:** https://ai.google.dev/edge/mediapipe/solutions/guide (and individual Google AI Edge Model Cards)
- **License:** **Apache 2.0** for `@mediapipe/tasks-vision` SDK and Google-hosted `BlazeFace`, `FaceLandmarker`, and `hair_segmenter.tflite` weights (permits academic and commercial use with attribution).
- **Component-by-Component Assessment (Do NOT treat as universally accurate):**
  1. **Face Detector (`BlazeFace`) — `Recommended`:** Short-range selfie detector; degrades at longer camera distances, harsh backlighting, or partial face occlusions.
  2. **Face Landmarker (478 landmarks) — `Recommended`:** Intended for interactive/AR applications (explicitly *not* life-critical or surveillance). Occlusions (hands, sunglasses, heavy bangs, full beards) and side angles introduce landmark error—requiring a **User Correction Gate** on derived face-shape estimates.
  3. **Hair Segmenter (`hair_segmenter.tflite`) — `Conditional`:** Optimized for single-person front-facing selfies within ~1.5 m (~5 ft). Official model card explicitly notes failures on **thin/elongated hairstyles (fine braids, mohawks, wispy flyaways)**, dark hair on dark backgrounds, and **headwear (hats, beanies, scarves)**.
  4. **Hair Colour Recolouring — `Conditional`:** **Not a MediaPipe model** — a custom client-side HTML5 Canvas image-processing blend whose visual realism is bounded directly by the Hair Segmenter mask's edge quality.

---

## 5. Dataset & Database Verification Summary

- **`niten19/face-shape-dataset`** (`kaggle.com/datasets/niten19/face-shape-dataset`): **Confirmed 100% female celebrities** (5,000 images, CC0). Excluded from general training.
- **`UniqueData/facial-hair-classification-dataset`** (`huggingface.co/datasets/UniqueData/facial-hair-classification-dataset`): **Confirmed 44-image preview**, binary only, paid commercial license required. Excluded from training.
- **20–50 Image Consent-Based Evaluation Set:** Classified strictly as an **exploratory university evaluation set** — **insufficient evidence of broad demographic generalization**. Commercial launch requires a much larger, demographically balanced, consent-governed evaluation dataset.
- **MongoDB Atlas M0** (`mongodb.com/docs/atlas/reference/free-shared-limitations/`): **Confirmed 512 MB** (uncompressed BSON + indexes), 500 concurrent connections, 100 ops/sec, 10 GB/7-day transfer, and **30-day automatic idle pause**.
- **Cloudinary Free Plan** (`cloudinary.com/pricing`): **Confirmed 25 rolling 30-day credits** (1 credit = 1 GB storage OR 1 GB bandwidth OR 1,000 transforms), soft limit (no auto-charge), **permits commercial use**.
