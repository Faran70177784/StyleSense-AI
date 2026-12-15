# Phase 6 — Quality Assurance & Testing Plan

> **Reference:** Aligned with **Section 14 (Stage 8 — Testing)** and **Section 12.5 (Measure Your AI's Quality)** of the *Semester Project Guide*.

---

## 1. Objectives & Scope

Verify that **StyleSense AI** meets functional, security, AI quality, UX responsiveness, performance, and regression standards before Vercel production deployment.

| Test Area | Scope & Method | Tooling / Evidence |
| :--- | :--- | :--- |
| **1. Functional Testing** | Every user story (`US-01`–`US-10`), invalid inputs, edge cases, and CRUD lifecycles. | `docs/testing/test-cases.md` + automated scripts |
| **2. Security Testing** | Auth guards (`401`), IDOR/cross-user access (`404`), Zod validation (`400`), upload magic-byte & size checks (`400`/`413`), rate limits (`429`), secret hygiene, `npm audit`. | `docs/testing/security-review.md` + `scripts/run-qa-evaluation.ts` |
| **3. AI Quality Evaluation** | Geometric face-shape benchmark (Accuracy, Precision, Recall, F1), recommendation ranking & beard pairing, Zod anti-hallucination guard, try-on fallback, plus real-photo 20–50 image evaluation protocol. | `docs/testing/ai-evaluation.md` + `scripts/run-qa-evaluation.ts` |
| **4. UX & Responsiveness** | 360 px mobile + desktop layouts, navigation, loading/empty/error states, accessibility labels, image display. | Manual + responsive inspection |
| **5. Performance** | Production bundle sizes (`next build`), SSR/API response times (`next start`), client image compression (`≤ 1280 px`), serverless DB caching. | Measured build & HTTP timings |
| **6. Regression Testing** | Re-run full unit test suite (`test:ai-vision`, `test:qa`), `tsc --noEmit`, `next build`, and route smoke tests after all Phase 6 fixes. | Clean zero-error build + passing suites |

---

## 2. Environment & Honest Testing Boundary

- **Executed & Verified Locally:** TypeScript strict compilation, Next.js production build, automated unit & QA suites (`scripts/test-ai-modules-1-4.ts`, `scripts/run-qa-evaluation.ts`), static security scan, `npm audit`, and live HTTP route/auth-guard tests against `next start`.
- **Requires Live `.env.local` Credentials / Human Sessions (Not Fabricated):** End-to-end persistence tests requiring live MongoDB Atlas, Cloudinary, Gemini Flash, and Cloudflare Workers AI keys, plus the **5 real target user tests** and **real-photo evaluation set** (University Guide Stage 8). These are explicitly marked `Pending Live Credentials / User Testing` in `test-cases.md` and `ai-evaluation.md`.
