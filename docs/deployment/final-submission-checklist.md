# Final Submission Checklist (University Guide — Appendix B)

> **Honest Status Legend:**  
> `[x]` Verified complete in codebase / local testing.  
> `[ ]` Pending your live Vercel deployment, real `.env` keys, real user interviews, or final recording.

---

## 1. Live Application (Complete After Deploying to Vercel with Real Keys)
- [ ] The production Vercel URL opens on a phone (`360 px`) and a laptop, on mobile data and Wi-Fi, from a device other than mine.
- [ ] `GET https://<your-app>.vercel.app/api/health` returns HTTP `200` with `"status": "ok"`.
- [ ] A brand-new account can register, log in, log out, and log in again.
- [ ] Every "Must Have" and "Should Have" feature from the approved proposal works on the live URL.
- [ ] The core AI workflow works with at least 5 different real inputs, and invalid inputs (e.g., `.pdf`, no face, oversized image) show a clear message.
- [ ] History, dashboard, saved styles, and profile pages show correct data after logging out and back in.
- [ ] User A cannot see or change User B's data, even by editing IDs in the URL (returns HTTP `404`).
- [x] No page shows a blank screen, raw error, or stack trace (verified `app/error.tsx`, `app/not-found.tsx`, and safe JSON error handling).
- [x] Loading, empty, and error states exist on every data page (`/dashboard`, `/analyze`, `/analyze/[id]`, `/recommendations`, `/tryon`, `/catalogue/*`, `/saved`, `/history`, `/settings`).
- [ ] AI provider quota, database storage, and free-tier limits verified to last until results are announced.
- [ ] A test account with sample data exists (`demo@stylesense.ai`) and its credentials are added to `README.md`.

---

## 2. Code & Repository
- [x] No API keys, passwords, or connection strings anywhere in the repository or its history (verified via automated static scan).
- [x] `.env.example` lists every variable name (11 variables, zero secrets); `.gitignore` excludes `.env*`, `node_modules/`, `.next/`, and `*.tsbuildinfo`.
- [ ] Commit history pushed to GitHub under your own account showing steady, meaningful commits.
- [x] Code is clean, TypeScript-strict (`tsc --noEmit`: 0 errors), built cleanly (`next build`: 26/26 routes), and organized (`app/`, `components/`, `lib/ai.ts`, `lib/prompts.ts`, `lib/recommender.ts`, `lib/tryon-provider.ts`, `models/`).
- [ ] `README.md` finalized with live Vercel URL, GitHub link, screenshots, and evaluator test credentials.

---

## 3. Academic Documents & Submission Package
- [ ] Final report exported to PDF from `docs/deployment/final-report.md` (after inserting real interview quotes, live URL, and live testing results).
- [x] Test-case table (`docs/testing/test-cases.md`), automated test scripts (`test:ai-vision`, `test:qa`), security review (`docs/testing/security-review.md`), and bug report (`docs/testing/bug-report.md`) created.
- [ ] Real 5-user interview records (`docs/research/interview-results.md`) and 5-user live testing notes completed with genuine participants.
- [ ] Live 20–50 real-photo AI evaluation table in `docs/testing/ai-evaluation.md` populated (controlled 30-case geometric benchmark already measured and logged: 80.0% Top-1 / 96.7% Top-2 / 79.9% Macro F1).
- [ ] Demo video (3–5 minutes) recorded on the live Vercel URL following `docs/deployment/demo-script.md` and uploaded as an unlisted shareable link.
- [x] Presentation slide deck prepared (`docs/deployment/presentation-slides.md`) — export to PDF/PPTX with live screenshots.
- [x] AI-tool usage declaration included in `README.md` and `docs/deployment/final-report.md`.
- [ ] Instructor added as collaborator if the GitHub repository is private.
