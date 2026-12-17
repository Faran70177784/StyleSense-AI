import { FileText } from "lucide-react";
import { PublicHeader } from "@/components/layout/PublicHeader";
import { PublicFooter } from "@/components/layout/PublicFooter";

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#20211F]">
      <PublicHeader />

      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-[#E7E3DA] bg-white p-6 shadow-xs sm:p-10">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#B69A70]/40 bg-[#242521] text-[#B69A70]">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#B69A70]">
                Academic MVP Terms
              </p>
              <h1 className="font-display text-3xl font-semibold text-[#20211F]">
                Terms &amp; Conditions
              </h1>
            </div>
          </div>

          <div
            role="note"
            className="mt-5 rounded-xl border border-[#9A6B25]/35 bg-[#9A6B25]/5 p-4 text-xs leading-relaxed text-[#20211F]"
          >
            <strong>Academic Draft &amp; Legal Review Notice:</strong> These Terms and Conditions
            are an editable baseline for the StyleSense AI university demonstration. They have not
            undergone formal legal review and do not represent certified legal compliance for
            commercial operations.
          </div>

          <div className="mt-7 space-y-6 text-sm leading-relaxed text-[#77766F]">
            <section>
              <h2 className="font-display text-2xl font-semibold text-[#20211F]">
                1. Grooming Guidance Only
              </h2>
              <p className="mt-1.5">
                StyleSense AI provides facial proportion estimates, hairstyle/beard recommendations,
                and browser colour previews strictly for personal guidance. Actual salon or barber
                outcomes vary based on individual hair growth and stylist technique.
              </p>
            </section>

            <section>
              <h2 className="font-display text-2xl font-semibold text-[#20211F]">
                2. Photographs &amp; Acceptable Use
              </h2>
              <p className="mt-1.5">
                You may upload only photographs you own or have explicit permission to use. Do not
                upload third-party or minor photographs without consent, or attempt to circumvent
                authentication, ownership isolation, or quota limits.
              </p>
            </section>

            <section>
              <h2 className="font-display text-2xl font-semibold text-[#20211F]">
                3. Accounts &amp; Availability
              </h2>
              <p className="mt-1.5">
                Accounts and stored data can be permanently deleted from Profile Settings. This
                platform is provided &ldquo;as-is&rdquo; for academic evaluation, subject to free-tier
                hosting and database limits.
              </p>
            </section>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
