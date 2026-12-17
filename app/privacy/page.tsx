import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { PublicHeader } from "@/components/layout/PublicHeader";
import { PublicFooter } from "@/components/layout/PublicFooter";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#20211F]">
      <PublicHeader />

      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-[#E7E3DA] bg-white p-6 shadow-xs sm:p-10">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#B69A70]/40 bg-[#242521] text-[#B69A70]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#B69A70]">
                Data Protection
              </p>
              <h1 className="font-display text-3xl font-semibold text-[#20211F]">
                Privacy &amp; Consent Policy
              </h1>
            </div>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-[#77766F]">
            Uploaded photographs are personal data. StyleSense AI is engineered with explicit,
            opt-in granular consent, browser-side computer vision, strict per-user isolation, and
            clear deletion controls.
          </p>

          <div className="mt-7 space-y-6 text-sm leading-relaxed text-[#77766F]">
            <section>
              <h2 className="font-display text-2xl font-semibold text-[#20211F]">
                1. Separate, Opt-In Granular Consent
              </h2>
              <p className="mt-1.5">All consent checkboxes start unchecked by default:</p>
              <ul className="mt-2 list-disc space-y-1.5 pl-5">
                <li>
                  <strong className="text-[#20211F]">Processing Consent (Required to analyse):</strong>{" "}
                  Authorizes browser landmark extraction and server-side proportion scoring for that
                  session.
                </li>
                <li>
                  <strong className="text-[#20211F]">Optional Image Storage:</strong> Stores your
                  resized, EXIF-stripped portrait privately in Cloudinary (
                  <code className="rounded bg-[#F7F5F0] px-1.5 py-0.5 text-xs text-[#20211F]">
                    type: authenticated
                  </code>
                  ) for history access. Unchecked by default for ephemeral analysis.
                </li>
                <li>
                  <strong className="text-[#20211F]">Optional External Generative Preview:</strong>{" "}
                  Unchecked by default; strictly blocked (
                  <code className="rounded bg-[#F7F5F0] px-1.5 py-0.5 text-xs text-[#20211F]">
                    HTTP 403
                  </code>
                  ) unless explicitly granted and enabled on the server.
                </li>
                <li>
                  <strong className="text-[#20211F]">Optional Academic Evaluation:</strong> Unchecked
                  by default and never required to use StyleSense AI.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="font-display text-2xl font-semibold text-[#20211F]">
                2. Browser-Side Computer Vision &amp; Zero Photo AI Training
              </h2>
              <p className="mt-1.5">
                Face detection, 478-point landmark extraction, hair segmentation, and hair-colour
                tinting run locally in your browser via open-source MediaPipe WebAssembly. EXIF and
                GPS metadata are stripped locally before any upload. Customer photographs are{" "}
                <strong className="text-[#20211F]">never</strong> sent to Google Gemini Free Tier
                or used to train models.
              </p>
            </section>

            <section>
              <h2 className="font-display text-2xl font-semibold text-[#20211F]">
                3. Data Retention &amp; Deletion
              </h2>
              <ul className="mt-2 list-disc space-y-1.5 pl-5">
                <li>
                  <strong className="text-[#20211F]">Original Camera Files:</strong> Never retained;
                  only resized, EXIF-stripped copies are uploaded if storage consent is enabled.
                </li>
                <li>
                  <strong className="text-[#20211F]">Individual &amp; Account Deletion:</strong>{" "}
                  Deletes owned MongoDB records and issues authenticated Cloudinary deletion calls
                  (with retry queue protection so failed remote deletions are never silently
                  discarded).
                </li>
              </ul>
            </section>

            <section>
              <h2 className="font-display text-2xl font-semibold text-[#20211F]">
                4. User Rights &amp; Contact
              </h2>
              <p className="mt-1.5">
                Withdraw consent or permanently delete your account anytime from{" "}
                <Link href="/settings" className="font-semibold text-[#20211F] underline decoration-[#B69A70]">
                  Profile &amp; Settings
                </Link>
                , or reach out via our{" "}
                <Link href="/contact" className="font-semibold text-[#20211F] underline decoration-[#B69A70]">
                  Contact page
                </Link>
                .
              </p>
            </section>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
