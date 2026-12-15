import Link from "next/link";
import { FileText, ArrowLeft } from "lucide-react";

export default function TermsPage() {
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
          <FileText className="h-6 w-6 text-teal-800" />
          <h1 className="text-2xl font-bold text-stone-900">Terms and Conditions</h1>
        </div>

        <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-950">
          <strong>Initial Draft Notice:</strong> These Terms and Conditions are an editable
          academic/MVP baseline for StyleSense AI. They have not undergone professional legal
          review and do not represent certified legal compliance for commercial deployment.
        </p>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-stone-700">
          <section>
            <h2 className="font-bold text-stone-900">1. Guidance Only</h2>
            <p className="mt-1 text-stone-600">
              StyleSense AI provides hairstyle, beard, and grooming recommendations, facial
              proportion estimates, and visual previews strictly for personal guidance. Actual
              barber or salon results depend on individual hair characteristics, growth patterns,
              and stylist execution.
            </p>
          </section>

          <section>
            <h2 className="font-bold text-stone-900">2. Acceptable Use &amp; Photographs</h2>
            <p className="mt-1 text-stone-600">
              You agree to upload only photographs that you own or have explicit permission to use.
              Do not upload photographs of minors or third parties without consent, or attempt to
              bypass security, authentication, or rate-limiting protections.
            </p>
          </section>

          <section>
            <h2 className="font-bold text-stone-900">3. Accounts &amp; Termination</h2>
            <p className="mt-1 text-stone-600">
              You are responsible for maintaining the confidentiality of your account credentials.
              You may delete your account and associated personal data at any time from Profile
              &amp; Settings.
            </p>
          </section>

          <section>
            <h2 className="font-bold text-stone-900">4. Service Availability</h2>
            <p className="mt-1 text-stone-600">
              StyleSense AI is provided on an &ldquo;as-is&rdquo; basis during academic development
              and evaluation. Optional external services are subject to third-party availability
              and free-tier quotas.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
