# StyleSense AI — Project Owner Architecture Direction Approval Record

> **Status:** Approved by Project Owner (Phase 1 Research Gate Passed → Authorizes Phase 2 Project Proposal Only)  
> **Development Gate:** This approval does **not** authorize application coding. Phase 2 Project Proposal must be reviewed and approved before proceeding to Phase 3 (System Design).

---

## 1. Approved Core Architecture
1. Next.js App Router
2. React and TypeScript
3. Tailwind CSS
4. Node.js backend using Next.js Route Handlers
5. Zod for server-side input & output validation
6. MediaPipe Face Detector and Face Landmarker (Apache 2.0)
7. MediaPipe Hair Segmenter as a candidate (Apache 2.0)
8. Custom facial measurement and transparent recommendation algorithms
9. Separate AI explanation and virtual try-on services
10. Git and GitHub
11. Vercel as the intended university deployment platform, subject to Hobby non-commercial and privacy requirements (AI Model Training opted out)

## 2. Conditional Approvals (Candidates Subject to Testing & Safeguards)
- **MongoDB Atlas M0:** Acceptable for initial evaluation, subject to operational testing (512 MB cap, 30-day idle pause).
- **Mongoose:** Candidate for database integration.
- **Auth.js:** Candidate for authentication.
- **Cloudinary:** Candidate for image storage, subject to privacy, 25 rolling credits, and commercial terms.
- **Gemini API:** **Optional for structured explanations only**, with appropriate data safeguards (never Gemini Free with real customer photographs).
- **Cloudflare FLUX.2 Klein 4B:** **Experimental benchmarking only** (multi-reference `multipart/form-data`, `< 512×512` inputs; not a mandatory dependency until benchmarked).

## 3. Explicitly Rejected Approaches
- Deprecated **Stable Diffusion 1.5 Inpainting** (`@cf/runwayml/stable-diffusion-v1-5-inpainting`).
- Training general models on the **44-image `UniqueData` facial-hair preview**.
- Using the **100%-female `niten19` face-shape dataset** as a universal training dataset.
- Using **Gemini Free Tier with real customer photographs**.
- Treating **Vercel Hobby** as an approved commercial hosting plan.
- Assuming **FLUX.2** supports binary-mask inpainting without official API verification.

## 4. Approved Dataset & Virtual Try-On Strategies
- **Dataset Strategy:** Use pretrained Apache 2.0 models + transparent recommendation algorithms; maintain an exploratory consent-based evaluation set of 20–50 images for university evaluation with documented limitations and licenses.
- **Virtual Try-On Strategy:** Maintain a provider-independent `TryOnProvider` interface; benchmark FLUX.2 Klein 4B experimentally without making it a mandatory dependency until quality, identity preservation, reliability, and cost are verified.
