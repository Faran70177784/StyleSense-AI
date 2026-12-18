import Link from "next/link";
import { Sparkles, ShieldCheck, Sliders, AlertTriangle, ArrowRight } from "lucide-react";
import { PublicHeader } from "@/components/layout/PublicHeader";
import { PublicFooter } from "@/components/layout/PublicFooter";

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#20211F]">
      <PublicHeader />

      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-[#E7E3DA] bg-white p-6 shadow-xs sm:p-10">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#B69A70]/40 bg-[#242521] text-[#B69A70]">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#B69A70]">
                About StyleSense AI
              </p>
              <h1 className="font-display text-3xl font-semibold text-[#20211F]">
                Personal Grooming Advisory &amp; Methodology
              </h1>
            </div>
          </div>

          <div className="mt-8 space-y-6 text-sm leading-relaxed text-[#5F5E57]">
            <section>
              <h2 className="font-display text-2xl font-semibold text-[#20211F]">
                What StyleSense AI Does
              </h2>
              <p className="mt-2">
                StyleSense AI helps men and women understand facial proportions, record hair and
                beard preferences, compare ranked grooming options, preview hair-colour tints in
                the browser, and prepare a structured Barber &amp; Salon Reference Card.
              </p>
            </section>

            <section>
              <h2 className="font-display text-2xl font-semibold text-[#20211F]">
                The Problem We Address
              </h2>
              <p className="mt-2">
                Most grooming choices rely on generic reference photos that ignore facial balance,
                hair texture, and daily styling effort—leaving clients unsure what to ask for and
                barbers without clear length, fade, or maintenance details.
              </p>
            </section>

            <section className="rounded-2xl border border-[#E7E3DA] bg-[#F7F5F0] p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <Sliders className="h-4 w-4 text-[#737A66]" />
                <h2 className="font-display text-xl font-semibold text-[#20211F]">
                  Transparent 5-Factor Scoring Methodology
                </h2>
              </div>
              <p className="mt-2 text-xs">
                StyleSense AI pairs browser-side MediaPipe 478-point landmark measurements with your
                confirmed profile. Ranking uses a transparent rule-based formula—never a hidden
                black-box model:
              </p>
              <ul className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                <li className="rounded-xl border border-[#E7E3DA] bg-white px-3.5 py-2.5 text-[#20211F]">
                  <strong>30%</strong> · Face Proportion Compatibility
                </li>
                <li className="rounded-xl border border-[#E7E3DA] bg-white px-3.5 py-2.5 text-[#20211F]">
                  <strong>25%</strong> · Hair Texture Compatibility
                </li>
                <li className="rounded-xl border border-[#E7E3DA] bg-white px-3.5 py-2.5 text-[#20211F]">
                  <strong>20%</strong> · Length &amp; Density Fit
                </li>
                <li className="rounded-xl border border-[#E7E3DA] bg-white px-3.5 py-2.5 text-[#20211F]">
                  <strong>15%</strong> · Maintenance Effort Alignment
                </li>
                <li className="rounded-xl border border-[#E7E3DA] bg-white px-3.5 py-2.5 text-[#20211F] sm:col-span-2">
                  <strong>10%</strong> · Personal Style Vibe &amp; Coordinated Beard Pairing
                </li>
              </ul>
            </section>

            <section className="rounded-2xl border border-[#9A6B25]/30 bg-[#9A6B25]/5 p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-[#9A6B25]" />
                <h2 className="text-sm font-semibold text-[#20211F]">Honest Limitations</h2>
              </div>
              <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-xs text-[#5F5E57]">
                <li>
                  2D photographs cannot reliably measure cowlicks, crown swirls, hair porosity, or
                  unshaven beard growth density—uncertain traits stay &ldquo;unknown&rdquo; until you
                  confirm them.
                </li>
                <li>
                  Geometric face-shape estimates are heuristic guidance only (0.00–1.00 analysis
                  quality score, not a calibrated statistical probability).
                </li>
                <li>
                  Browser hair-colour preview recolours segmented hair pixels locally; it is not a
                  full 3D haircut transformation.
                </li>
              </ul>
            </section>

            <section>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#737A66]" />
                <h2 className="font-display text-2xl font-semibold text-[#20211F]">
                  Privacy-First Philosophy
                </h2>
              </div>
              <p className="mt-2">
                Optional cloud image storage defaults to off, EXIF/GPS metadata are stripped locally,
                user photos are never sent to Gemini Free Tier, and you can withdraw consent or
                delete your account at any time.
              </p>
            </section>
          </div>

          <div className="mt-8 flex flex-wrap gap-3 border-t border-[#E7E3DA] pt-6">
            <Link
              href="/register"
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#242521] px-5 text-sm font-semibold text-white transition hover:bg-[#32342E]"
            >
              Start Your Style Analysis
              <ArrowRight className="h-4 w-4 text-[#B69A70]" />
            </Link>
            <Link
              href="/contact"
              className="inline-flex h-11 items-center rounded-xl border border-[#E7E3DA] bg-[#F7F5F0] px-5 text-sm font-semibold text-[#20211F] hover:border-[#B69A70]"
            >
              Contact Team
            </Link>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
