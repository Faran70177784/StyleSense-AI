# StyleSense AI — Technical Decisions Log

| Area | Decision | Reasoning |
|---|---|---|
| Full-Stack Framework | Next.js 15 App Router + React 19 + TypeScript (strict) + Tailwind CSS v4 | Satisfies university Node.js full-stack requirement with unified SSR, Route Handlers, and type safety. |
| Database | MongoDB Atlas (M0) + Mongoose (14 models) | Flexible schema for nested barber specs, landmark ratios, and rapid academic iteration; free M0 tier (512 MB). |
| Authentication | Auth.js v5 + `bcryptjs` | Open-source, zero per-MAU lock-in, server-side session verification, strict role enforcement (`role: "user"` default). |
| Rate Limiting | Persistent MongoDB TTL `RateLimit` collection + per-user `dailyQuota` | Replaced in-memory `Map` so rate limits work reliably across stateless Vercel serverless instances. |
| Computer Vision | Client-side `@mediapipe/tasks-vision` (Apache 2.0) | Zero server GPU cost, Apache 2.0 commercial-friendly license, and portraits stay in-browser during landmark extraction. |
| Gemini Privacy Boundary | Strictly optional text-only grounded explanations; zero user photos sent | Avoids Google Gemini Free Tier model-training data terms on customer photographs; falls back cleanly to deterministic explanations. |
| Virtual Try-On | Provider-independent `TryOnProvider` + instant browser hair-colour Canvas + experimental `CloudflareFlux2Klein4BProvider` (disabled by default) | Removed deprecated SD 1.5 inpainting; avoids unsupported binary-mask claims on FLUX.2 Klein 4B; preserves zero-quota browser preview. |
| Upload Cap | 4 MB (`MAX_UPLOAD_BYTES`) + client EXIF/GPS stripping | Safely below Vercel Hobby's 4.5 MB serverless body cap while protecting user location privacy. |
| Styling & Palette | Refined neutral off-white (`#FAF9F6`), deep charcoal (`stone-900`), and restrained teal accent | Professional SaaS grooming aesthetic without heavy gradients or clutter. |
