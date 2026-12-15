# StyleSense AI — Reference Resources

> **Maintenance Rule:** This document tracks all academic guides, datasets, competitors, and official technical references for **StyleSense AI**. Datasets are strictly separated from competitor applications.  
> **Selection Status Policy:** Every technology below is classified as a **candidate** (`Recommended`, `Conditional`, `Not Recommended`, or `Requires Further Testing`) — **none is marked as an approved production dependency until the project owner formally approves the architecture.**

---

## 1. University Requirements

### 1.1 AI Full Stack Project Guide (`From Idea to Live AI App` PDF, 36 pages)
- **Reference:** Attached university *Semester Project Guide: From Idea to Live AI App*
- **Purpose:** Primary academic specification defining mandatory requirements, 10 project stages, Idea Quality Test (16-point rubric), 7-step AI pipeline, Level 1–4 AI depth rubric, Appendix A Proposal Template, and Appendix B Final Submission Checklist.
- **Relevant Implementation Stage:** All Phases (Discovery through Final Submission).
- **Important Limitations:** Exact semester milestone dates and final instructor mark weightings are announced separately by the course instructor.
- **Licensing / Pricing Considerations:** Internal university academic handbook.

### 1.2 Next.js Documentation (Recommended Path A Full-Stack Candidate)
- **URL:** https://nextjs.org/docs
- **Classification:** **Recommended** *(Candidate — Awaiting Owner Approval)*
- **Purpose:** Official reference for Next.js App Router, React Server/Client Components, Node.js API Route Handlers, and Middleware.
- **Relevant Implementation Stage:** System Design, Full-Stack Development, Testing, Deployment.
- **Important Limitations:** Serverless Route Handlers on Vercel Hobby have strict execution duration limits and a **4.5 MB** request body size cap; Linux builds enforce case-sensitive imports.
- **Licensing / Pricing Considerations:** Open-source (**MIT License**), free for academic and commercial use.

---

## 2. Datasets (Research & Evaluation Resources — Not Competitors)

### 2.1 Matting HairFaces
- **URL:** https://www.kaggle.com/datasets/tapakah68/matting-hairfaces
- **Classification:** **Not Recommended**
- **Purpose:** Potential hair segmentation and portrait matting research.
- **Relevant Implementation Stage:** Phase 1 (Dataset Research).
- **Important Limitations:** Exact slug `tapakah68/matting-hairfaces` did not resolve publicly during verification; related `tapakah68` datasets require direct Kaggle verification.
- **Licensing / Pricing Considerations:** Unverified; datasets published by `tapakah68` are commonly restricted to **non-commercial licenses** (e.g., `CC BY-NC-ND 4.0`).

### 2.2 Facial Hair Classification Dataset
- **URL:** https://huggingface.co/datasets/UniqueData/facial-hair-classification-dataset
- **Classification:** **Not Recommended**
- **Purpose:** Facial hair presence research (`beard` vs. `no_beard`).
- **Relevant Implementation Stage:** Phase 1 (Dataset Research).
- **Important Limitations:** Public Hugging Face listing contains **only 44 images (preview sample)** with binary `beard`/`no_beard` labels only (no beard style categories). Unsuitable as a general training dataset.
- **Licensing / Pricing Considerations:** Evaluation preview only; full dataset and **commercial use require purchasing a paid license** from TrainingData.pro.

### 2.3 Face Shape Dataset
- **URL:** https://www.kaggle.com/datasets/niten19/face-shape-dataset
- **Classification:** **Not Recommended** *(for general training)* / **Conditional** *(partial female benchmark only)*
- **Purpose:** Face-shape classification research across 5 classes (`Heart`, `Oblong`, `Oval`, `Round`, `Square`; 5,000 images: 800 train / 200 test per class).
- **Relevant Implementation Stage:** Phase 1 (Dataset Research) & Exploratory Evaluation Reference.
- **Important Limitations:** **100% female celebrities (0% male faces, no bearded jawlines)**, missing `Diamond` class, studio/makeup bias. Cannot be used as a general training dataset.
- **Licensing / Pricing Considerations:** **CC0: Public Domain** (celebrity likeness rights still apply in commercial products).

---

## 3. Competitors (Existing Products)

### 3.1 BeardStyle AI
- **URL:** https://play.google.com/store/apps/details?id=com.aisoftwares.beardstyleai
- **Purpose:** Android competitor benchmark for virtual AI beard try-on.
- **Relevant Implementation Stage:** Phase 1 (Competitor Analysis) & Phase 2 (Proposal).
- **Important Limitations:** Beard-only, Android-only, no explainable facial-proportion analysis, no Barber Reference Card.
- **Licensing / Pricing Considerations:** Proprietary commercial app (free install; exact IAP tiers not publicly verified). Reference only.

### 3.2 AI Haircut Application (`Man Ai Hairstyle Photo Editor`)
- **URL:** https://play.google.com/store/apps/details?id=com.sobkhobor.haircut
- **Purpose:** Android competitor benchmark for men's face-shape detection and hairstyle/beard/colour overlays.
- **Relevant Implementation Stage:** Phase 1 (Competitor Analysis) & Phase 2 (Proposal).
- **Important Limitations:** Men-focused overlay editor; lacks transparent multi-factor reasoning, user correction of uncertain AI, women's hairstyle support, and Barber Reference Cards.
- **Licensing / Pricing Considerations:** Proprietary freemium app (exact IAP tiers not publicly verified). Reference only.

---

## 4. Development Stack Candidates

| Technology | Official URL | Classification | Purpose | Stage | Important Limitations | Licensing / Pricing |
| :--- | :--- | :---: | :--- | :---: | :--- | :--- |
| **Next.js** | https://nextjs.org/docs | **Recommended** | Full-stack React + Node.js Route Handlers | Design–Deploy | Serverless timeouts & 4.5 MB body limit on Vercel | **MIT** (Free) |
| **TypeScript** | https://www.typescriptlang.org/docs/ | **Recommended** | End-to-end static type safety | Dev–Deploy | Compile-time only; runtime validation still requires Zod | **Apache 2.0** (Free) |
| **Tailwind CSS** | https://tailwindcss.com/docs | **Recommended** | Mobile-first (`360 px`) responsive UI | Dev–Testing | Requires disciplined reusable components | **MIT** (Free) |
| **Vercel (Hobby)** | https://vercel.com/docs | **Conditional** | Academic hosting & preview deployments | Deployment | **Non-commercial only**; **opted in by default to AI model training** (must opt out in Team Settings → Data Preferences); **4.5 MB** request body limit; ephemeral disk | Free Hobby (non-commercial); **Pro (\$20+/mo) required for commercial use** (opted out of AI training by default) |
| **MongoDB Atlas (M0)** | https://www.mongodb.com/docs/ | **Recommended** | Persistent NoSQL DB for nested AI JSON & history | Design–Deploy | **512 MB** uncompressed BSON+indexes cap; 500 max connections; 100 ops/sec; 10 GB/7-day transfer; **auto-pauses after 30 days idle** | **SSPL** (Free M0; paid Flex/M10+ for commercial scale) |
| **Auth.js** | https://authjs.dev/ | **Recommended** | Open-source auth & HTTP-only sessions | Design–Deploy | Requires `AUTH_SECRET` and `trustHost: true` on Vercel | **ISC** (Free, no MAU billing cliff) |
| **Zod** | https://zod.dev/ | **Recommended** | API request & AI JSON output validation | Dev–Testing | Bound all `.max()` lengths/arrays | **MIT** (Free) |
| **PostgreSQL** | https://www.postgresql.org/docs/ | **Conditional** | Relational database alternative | Research/Design | Stricter schema migrations for evolving AI payloads | **PostgreSQL License** (Free OSS; managed free tiers capped) |
| **Prisma** | https://www.prisma.io/docs | **Conditional** | Type-safe ORM candidate for PostgreSQL | Research/Design | Only applicable if PostgreSQL is chosen | **Apache 2.0** (Free) |
| **Clerk** | https://clerk.com/docs | **Conditional** | Managed auth SaaS candidate | Research/Design | Vendor lock-in & MAU-based paid tiers | Freemium SaaS |

---

## 5. Computer Vision Documentation (Components Separated)

### 5.1 MediaPipe Vision Components (`@mediapipe/tasks-vision`)
- **URL:** https://ai.google.dev/edge/mediapipe/solutions/guide
- **Important Note:** MediaPipe components are **separate models with distinct limitations** and must not be assumed universally accurate across all demographics, lighting, or hairstyles.

| Component | Classification | Purpose | Stage | Verified Limitations | License / Cost |
| :--- | :---: | :--- | :---: | :--- | :--- |
| **Face Detector** (`BlazeFace`) | **Recommended** | Detect face presence, count, and bounding box | AI Pipeline | Short-range/selfie optimized; degrades with distance, harsh shadows, or heavy occlusion | **Apache 2.0** (Free, client WASM) |
| **Face Landmarker** (478 landmarks) | **Recommended** | Extract 3D facial mesh & head pose for geometric proportions | AI Pipeline | Intended for AR/interactive apps (not life-critical); occlusions (hands/bangs/beards) & extreme angles distort landmarks | **Apache 2.0** (Free, client WASM) |
| **Hair Segmenter** (`hair_segmenter.tflite`) | **Conditional** | Pixel-level hair mask for coverage & colour preview | AI Pipeline | Selfie-mode only (≤ 1.5 m, single person); struggles with fine braids, mohawks, flyaways, dark-on-dark backgrounds, and hats/headwear | **Apache 2.0** (Free, client WASM) |
| **Hair Colour Recolouring** *(Custom Canvas)* | **Conditional** | Client-side luminance-preserving colour tint inside hair mask | Virtual Try-On | **Not a MediaPipe model**; visual quality depends directly on Hair Segmenter mask boundary accuracy | Custom project code (Free) |

### 5.2 OpenCV
- **URL:** https://docs.opencv.org/
- **Classification:** **Not Recommended** *(for V1 Vercel Node.js deployment)*
- **Purpose:** Classical computer vision reference.
- **Relevant Implementation Stage:** Phase 1 (Feasibility).
- **Important Limitations:** Native C++/Python binaries add hosting complexity on Vercel Node.js when MediaPipe WASM covers V1 CV tasks natively.
- **Licensing / Pricing Considerations:** **Apache 2.0** (Free open-source).

### 5.3 Hugging Face
- **URL:** https://huggingface.co/docs
- **Classification:** **Requires Further Testing** *(Research Reference Only)*
- **Purpose:** Pretrained vision models, datasets, and Gradio Spaces (e.g., `AIRI-Institute/HairFastGAN`).
- **Relevant Implementation Stage:** Phase 1 & Try-On Benchmarking.
- **Important Limitations:** Automated Serverless Inference API requires paid credits/PRO; public ZeroGPU Spaces suffer from unpredictable queue delays; HairFastGAN supports **head hair only (no beards)**.
- **Licensing / Pricing Considerations:** Individual model/dataset licenses vary (Apache 2.0, MIT, CC-BY-NC) — verify each repo separately.

---

## 6. Generative & Multimodal AI Documentation

### 6.1 Google Gemini API
- **URL:** https://ai.google.dev/gemini-api/docs
- **Classification:** **Conditional** *(Optional Explanation / Multimodal Analysis — Never Mandatory for Unconsented Real Customer Photos on Free Tier)*
- **Purpose:** Structured natural-language explanations (kept strictly separate from image generation) and optional multimodal hair/beard attribute estimation.
- **Relevant Implementation Stage:** AI Pipeline & Explanations.
- **Important Limitations:**
  - **Free Tier excludes native image generation/editing** (Imagen / Nano Banana return `limit: 0` / HTTP 429 without billing; paid starts ~\$0.0336 per 1K image).
  - **Free Tier Data Policy:** Google may use Free Tier API inputs and outputs to improve/train its products. **Paid Tier** disables model training on API data.
- **Licensing / Pricing Considerations:** Free tier for select Flash text/multimodal input models (rate-limited); Paid Tier required for commercial privacy and any image output.

### 6.2 Cloudflare Workers AI (FLUX.2 Family & Deprecated SD 1.5)
- **URL:** https://developers.cloudflare.com/workers-ai/
- **Purpose:** Serverless edge image models with 10,000 free Neurons/day (resets 00:00 UTC; paid \$0.011/1,000 Neurons) and Zero Data Retention.
- **Relevant Implementation Stage:** Virtual Try-On Research & Benchmarking.
- **Verified Model Status:**
  - **`@cf/runwayml/stable-diffusion-v1-5-inpainting`:** **Not Recommended** — officially marked **Deprecated (Nov 2026)** and prone to identity drift/beard bleeding.
  - **`@cf/black-forest-labs/flux-2-klein-4b`:** **Requires Further Testing (Experimental)** — Apache 2.0 upstream; `multipart/form-data` with up to 4 reference images (`input_image_0..3`, each `< 512×512`); **no official binary mask inpainting parameter confirmed**; 5.37 Neurons/input tile + 26.05 Neurons/output tile.
  - **`@cf/black-forest-labs/flux-2-klein-9b`:** **Not Recommended** *(for commercial)* / **Requires Further Testing** — **FLUX Non-Commercial License** upstream; 1,363.64 Neurons for first MP + 181.82/input MP.
  - **`@cf/black-forest-labs/flux-2-dev`:** **Not Recommended** *(for commercial)* / **Requires Further Testing** — **FLUX Non-Commercial License** upstream; 18.75 Neurons/input tile/step + 37.50 Neurons/output tile/step (high Neuron burn).

---

## 7. Image Storage Documentation

### 7.1 Cloudinary
- **URL:** https://cloudinary.com/documentation
- **Classification:** **Recommended** *(Candidate — Awaiting Owner Approval)*
- **Purpose:** Cloud storage, automatic resizing, and signed server-side deletion for user portraits and previews.
- **Relevant Implementation Stage:** Full-Stack Development & Deployment.
- **Important Limitations:** Free plan provides **25 rolling 30-day credits** (1 credit = 1 GB storage OR 1 GB bandwidth OR 1,000 transformations); soft cap triggers warnings/restrictions if exceeded.
- **Licensing / Pricing Considerations:** Free plan **explicitly permits commercial use** (no credit card required); paid Plus tier or Cloudflare R2 needed at higher traffic.
