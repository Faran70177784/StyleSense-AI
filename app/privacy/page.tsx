import Link from "next/link";
import { ShieldCheck, ArrowLeft } from "lucide-react";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#FAF9F6] px-4 py-10 text-stone-900 sm:px-6">
      <div className="mx-auto max-w-3xl rounded-2xl border border-stone-200 bg-white p-6 shadow-xs sm:p-10">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to StyleSense AI
        </Link>

        <div className="mt-5 flex items-center gap-2.5">
          <ShieldCheck className="h-6 w-6 text-teal-800" />
          <h1 className="text-2xl font-bold text-stone-900">Privacy &amp; Photo Data Policy</h1>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-stone-600">
          Uploaded photographs are personal data. StyleSense AI is engineered with explicit,
          granular consent, browser-side computer vision, strict per-user isolation, and
          straightforward deletion controls.
        </p>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-stone-700">
          <section>
            <h2 className="font-bold text-stone-900">1. Separate, Granular Consent</h2>
            <p className="mt-1 text-stone-600">
              Before processing a photograph, you choose permissions independently:
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-stone-600">
              <li>
                <strong>Analysis Processing (Required to run analysis):</strong> Allows browser-side
                facial landmark extraction and server-side geometric ratio scoring.
              </li>
              <li>
                <strong>Optional Image Storage:</strong> Stores your resized, EXIF-stripped portrait
                in Cloudinary so you can revisit it in your History. Unchecking this keeps the
                portrait ephemeral (not persisted in cloud storage).
              </li>
              <li>
                <strong>Optional External Generative Preview:</strong> Only applies if an
                experimental generative try-on provider is enabled on the server.
              </li>
              <li>
                <strong>Optional Academic Evaluation:</strong> Disabled by default; never required
                to use StyleSense AI.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="font-bold text-stone-900">2. How AI &amp; Image Processing Work</h2>
            <p className="mt-1 text-stone-600">
              Face detection, 478-point landmark extraction, hair segmentation, and instant hair
              colour recolouring run locally in your browser using open-source MediaPipe
              WebAssembly. EXIF and GPS metadata are stripped before any upload. StyleSense AI does
              <strong> not</strong> send customer photographs to Google Gemini Free Tier. If
              configured, Gemini receives only structured, non-identifying text attributes (such as
              face-shape category and hair texture) to phrase style explanations. We never infer
              sensitive attributes such as ethnicity, religion, or health status.
            </p>
          </section>

          <section>
            <h2 className="font-bold text-stone-900">3. Retention &amp; Deletion</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-stone-600">
              <li>
                <strong>Original Uploads:</strong> Resized and stripped of EXIF metadata before
                optional storage; original camera files are never retained.
              </li>
              <li>
                <strong>Individual Deletion:</strong> Deleting an analysis from your History removes
                associated database records and issues a Cloudinary API deletion request for any
                stored image asset.
              </li>
              <li>
                <strong>Account Deletion:</strong> Permanently removes your account, preferences,
                analyses, saved styles, barber cards, feedback, consent records, and issues
                Cloudinary deletion requests for stored assets.
              </li>
              <li>
                <strong>Third-Party Caveat:</strong> While StyleSense AI calls Cloudinary&apos;s
                deletion API immediately, short-lived CDN edge caches or external provider backups
                are governed by the provider&apos;s published retention policies.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="font-bold text-stone-900">4. Withdrawing Consent &amp; Contact</h2>
            <p className="mt-1 text-stone-600">
              You can withdraw consent or delete your account anytime from Profile &amp; Settings,
              or reach out via our{" "}
              <Link href="/contact" className="font-semibold text-teal-800 underline">
                Contact page
              </Link>
              .
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
