import Link from "next/link";
import { ArrowLeft, Sparkles, ShieldCheck, Sliders, AlertTriangle } from "lucide-react";

export default function AboutPage() {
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
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-stone-900 text-teal-400">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-stone-900">
              About StyleSense AI
            </h1>
            <p className="text-xs font-medium text-stone-500">
              Your Face. Your Style. Your Confidence.
            </p>
          </div>
        </div>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-stone-700">
          <section>
            <h2 className="text-base font-bold text-stone-900">What StyleSense AI Does</h2>
            <p className="mt-2 text-stone-600">
              StyleSense AI is a personal hairstyle, beard, and grooming recommendation platform.
              It helps men and women analyse facial proportions, record hair characteristics and
              maintenance preferences, compare tailored styles, preview hair colours in the
              browser, and generate a structured Barber &amp; Salon Reference Card.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-stone-900">The Problem It Addresses</h2>
            <p className="mt-2 text-stone-600">
              Choosing a haircut or beard style often relies on guesswork or celebrity reference
              photos that ignore facial proportions, hair texture, and daily styling effort. Many
              customers also struggle to communicate exact guard lengths, fade heights, and styling
              details clearly to a barber or hairstylist.
            </p>
          </section>

          <section className="rounded-xl border border-stone-200 bg-[#FAF9F6] p-5">
            <div className="flex items-center gap-2">
              <Sliders className="h-4 w-4 text-teal-800" />
              <h2 className="text-base font-bold text-stone-900">How Our Recommendation Process Works</h2>
            </div>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-stone-600">
              <li>
                <strong>Browser Computer Vision:</strong> Open-source MediaPipe Face Landmarker
                (478 landmarks) measures facial proportions locally in your browser.
              </li>
              <li>
                <strong>User-Confirmed Profile:</strong> You review the geometric face-shape
                estimate and confirm or correct hair texture, density, length, and beard goals.
              </li>
              <li>
                <strong>Transparent Weighted Ranking:</strong> A documented 5-factor algorithm
                weights face compatibility (30%), hair texture (25%), length &amp; density (20%),
                maintenance level (15%), and personal style (10%). This is a transparent rule-based
                scoring engine—not a black-box trained ML model.
              </li>
              <li>
                <strong>Actionable Output:</strong> Every recommendation explains why it matched,
                notes potential maintenance trade-offs, and builds a Barber Reference Card.
              </li>
            </ul>
          </section>

          <section className="rounded-xl border border-amber-200 bg-amber-50/70 p-5">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-800" />
              <h2 className="text-base font-bold text-amber-950">Honest Limitations</h2>
            </div>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-xs text-amber-900">
              <li>
                2D photographs cannot reliably measure cowlicks, hair porosity, crown swirls, or
                exact beard growth density.
              </li>
              <li>
                Face-shape labels are geometric estimates affected by camera lens distortion,
                lighting, hairlines, and facial hair—never absolute truths.
              </li>
              <li>
                Browser hair-colour preview recolours segmented hair pixels; it is not a full
                3D haircut simulation.
              </li>
            </ul>
          </section>

          <section>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-teal-800" />
              <h2 className="text-base font-bold text-stone-900">Privacy-First Philosophy</h2>
            </div>
            <p className="mt-2 text-stone-600">
              StyleSense AI separates processing consent from optional image storage, strips
              EXIF/GPS metadata on upload, avoids sending customer photos to free-tier AI models
              that train on user inputs, and lets you delete individual analyses or your entire
              account at any time.
            </p>
          </section>
        </div>

        <div className="mt-8 flex flex-wrap gap-3 border-t border-stone-200 pt-6">
          <Link
            href="/register"
            className="rounded-xl bg-stone-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-stone-800"
          >
            Create Free Account
          </Link>
          <Link
            href="/contact"
            className="rounded-xl border border-stone-300 bg-white px-5 py-2.5 text-sm font-semibold text-stone-800 hover:bg-stone-50"
          >
            Contact Us
          </Link>
        </div>
      </div>
    </div>
  );
}
