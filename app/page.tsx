import Link from "next/link";
import {
  Sparkles,
  Camera,
  Scissors,
  ShieldCheck,
  Sliders,
  ClipboardList,
  ArrowRight,
  CheckCircle2,
  Eye,
  Lock,
  HelpCircle,
  UserCheck,
  Scale,
} from "lucide-react";
import { PublicHeader } from "@/components/layout/PublicHeader";
import { PublicFooter } from "@/components/layout/PublicFooter";

const WORKFLOW_STEPS = [
  {
    step: "01",
    icon: Camera,
    title: "Facial Analysis",
    detail:
      "Browser-side MediaPipe Face Landmarker extracts 478 landmarks locally while validating pose, lighting, and sharpness—never sending raw portraits to unconsented providers.",
  },
  {
    step: "02",
    icon: Sliders,
    title: "User-Confirmed Hair Profile",
    detail:
      "Review measured facial ratios alongside an honest heuristic analysis-quality indicator, and confirm hair texture, density, length, and beard goals manually.",
  },
  {
    step: "03",
    icon: Scale,
    title: "Personalized Recommendations",
    detail:
      "A transparent 5-factor formula ranks curated cuts (30% face, 25% texture, 20% length & density, 15% maintenance, 10% style vibe) with trade-off notes.",
  },
  {
    step: "04",
    icon: Eye,
    title: "Hair-Colour Preview",
    detail:
      "Preview hair-colour tints locally in your browser using MediaPipe hair segmentation and an interactive before/after slider—with zero external AI quota.",
  },
  {
    step: "05",
    icon: ClipboardList,
    title: "Barber Reference Card",
    detail:
      "Carry a structured, print/PDF-ready consultation document specifying top length, side taper, fade height, back neckline, beard guards, and styling steps.",
  },
];

const FAQS = [
  {
    q: "Are StyleSense AI recommendations guaranteed to look identical on me?",
    a: "No. Facial proportion estimates, match scores, and hair-colour previews are structured grooming guidance—not guaranteed predictions. Real results depend on cowlicks, hair growth direction, natural density, and your barber or stylist's execution.",
  },
  {
    q: "Are my uploaded portraits used to train AI models?",
    a: "Never without separate explicit consent. Face landmarks and hair segmentation run locally inside your browser via WebAssembly, customer photographs are never sent to Gemini Free Tier, and optional cloud storage defaults to off.",
  },
  {
    q: "Do I have to save my photo in cloud storage to get recommendations?",
    a: "No. Storage consent defaults to unchecked. You can run an ephemeral analysis session for facial proportions, hair profile confirmation, and ranked recommendations without uploading to Cloudinary.",
  },
  {
    q: "Does the platform serve both men and women without assumptions?",
    a: "Yes. StyleSense AI provides dedicated men's hairstyle, women's hairstyle, and beard catalogues, and lets you choose or switch grooming categories freely during onboarding or analysis.",
  },
  {
    q: "Is the browser hair-colour preview a full generative haircut change?",
    a: "No. Browser preview tints the MediaPipe hair-segmentation region so you can explore shades locally with full identity preservation. Generative hairstyle/beard editing remains disabled by default behind an experimental provider boundary.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F7F5F0] text-[#20211F]">
      <PublicHeader />

      <main>
      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 lg:pb-24 lg:pt-20">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#B69A70]/40 bg-white px-3.5 py-1.5 text-xs font-medium text-[#20211F]">
              <Sparkles className="h-3.5 w-3.5 text-[#B69A70]" />
              <span>Your Face. Your Style. Your Confidence.</span>
            </div>

            <h1 className="font-display mt-6 text-4xl font-semibold tracking-tight text-[#20211F] sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08]">
              Your Best Look Starts With{" "}
              <span className="italic text-[#737A66]">Understanding Your Face.</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#77766F] sm:text-lg">
              Discover hairstyles, beard styles, and grooming recommendations shaped around your
              facial proportions, confirmed hair characteristics, and lifestyle.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/register"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#242521] px-6 text-sm font-semibold text-white transition hover:bg-[#32342E]"
              >
                Start Your Style Analysis
                <ArrowRight className="h-4 w-4 text-[#B69A70]" />
              </Link>
              <Link
                href="/catalogue/hairstyles"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-[#E7E3DA] bg-white px-6 text-sm font-semibold text-[#20211F] transition hover:border-[#B69A70]"
              >
                <Scissors className="h-4 w-4 text-[#737A66]" />
                Explore Styles
              </Link>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs font-medium text-[#77766F]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#737A66]" />
                On-Device 478 Facial Landmarks
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#737A66]" />
                Separate Consent &amp; Full Deletion
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#737A66]" />
                Men&apos;s, Women&apos;s &amp; Beard Guidance
              </span>
            </div>
          </div>

          {/* Executive Editorial Sample Consultation Card */}
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-[#E7E3DA] bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-white/10 bg-[#242521] px-5 py-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#B69A70]">
                    Barber &amp; Salon Reference Card
                  </p>
                  <p className="text-xs text-[#D7D2C7]">Structured Consultation Output</p>
                </div>
                <span className="rounded-full border border-[#B69A70]/40 bg-white/5 px-2.5 py-0.5 text-[11px] font-medium text-[#F7F5F0]">
                  Sample Demonstration
                </span>
              </div>

              <div className="space-y-4 p-5">
                <div className="flex items-center justify-between rounded-xl border border-[#E7E3DA] bg-[#F7F5F0] p-3.5">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#77766F]">
                      Illustrative Profile
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-[#20211F]">
                      Oval Estimate · Wavy (Confirmed)
                    </p>
                  </div>
                  <span className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-[#737A66] ring-1 ring-[#E7E3DA]">
                    Sample Match
                  </span>
                </div>

                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#20211F]">
                    Textured Crop with Mid Fade
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#77766F]">
                    Balanced proportions pair cleanly with point-cut texture on top and a neat mid
                    taper aligned to a low-maintenance routine.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-xl border border-[#E7E3DA] p-3">
                    <p className="font-semibold text-[#20211F]">Top Length</p>
                    <p className="mt-0.5 text-[#77766F]">1.5–2.5 in, point-cut</p>
                  </div>
                  <div className="rounded-xl border border-[#E7E3DA] p-3">
                    <p className="font-semibold text-[#20211F]">Sides &amp; Fade</p>
                    <p className="mt-0.5 text-[#77766F]">Mid fade (#0 to #2)</p>
                  </div>
                  <div className="rounded-xl border border-[#E7E3DA] p-3">
                    <p className="font-semibold text-[#20211F]">Beard Pairing</p>
                    <p className="mt-0.5 text-[#77766F]">Heavy Stubble (3–5 mm)</p>
                  </div>
                  <div className="rounded-xl border border-[#E7E3DA] p-3">
                    <p className="font-semibold text-[#20211F]">Daily Upkeep</p>
                    <p className="mt-0.5 text-[#77766F]">Low · Matte clay</p>
                  </div>
                </div>

                <p className="text-[11px] text-[#77766F]">
                  Sample illustration only—never represents a real user&apos;s analysis. Guidance
                  only, not a guaranteed outcome.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Product Demonstration / How It Works */}
      <section className="border-t border-[#E7E3DA] bg-white py-16 lg:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B69A70]">
              How It Works
            </p>
            <h2 className="font-display mt-2 text-3xl font-semibold text-[#20211F] sm:text-4xl">
              Five transparent steps from portrait to salon chair
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#77766F]">
              Every stage keeps you in control—review geometric estimates, supply uncertain hair
              traits manually, and inspect why each style was ranked.
            </p>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {WORKFLOW_STEPS.map(({ step, icon: Icon, title, detail }) => (
              <div
                key={step}
                className="flex flex-col rounded-2xl border border-[#E7E3DA] bg-[#F7F5F0]/60 p-5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#242521] text-[#B69A70]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="font-display text-lg font-semibold text-[#B69A70]">{step}</span>
                </div>
                <h3 className="mt-4 text-sm font-semibold text-[#20211F]">{title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#77766F]">{detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Platform Capabilities & Grooming Discovery */}
      <section id="capabilities" className="border-t border-[#E7E3DA] bg-[#F7F5F0] py-16 lg:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B69A70]">
              Editorial Grooming Platform
            </p>
            <h2 className="font-display mt-2 text-3xl font-semibold text-[#20211F] sm:text-4xl">
              Precision guidance for hairstyles, beards &amp; barbershop clarity
            </h2>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            <article className="flex flex-col rounded-2xl border border-[#E7E3DA] bg-white p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F7F5F0] text-[#737A66] ring-1 ring-[#E7E3DA]">
                <Scissors className="h-5 w-5" />
              </div>
              <h3 className="font-display mt-5 text-2xl font-semibold text-[#20211F]">
                Hairstyle Discovery
              </h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-[#77766F]">
                Curated men&apos;s and women&apos;s cuts across short, medium, and long silhouettes—from
                Textured Crops and Classic Side Parts to Soft Layered Lobs, Curtain Bangs, and
                Defined Curly Shags.
              </p>
              <Link
                href="/catalogue/hairstyles"
                className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#20211F] hover:text-[#737A66]"
              >
                Browse Hairstyle Library <ArrowRight className="h-3.5 w-3.5 text-[#B69A70]" />
              </Link>
            </article>

            <article className="flex flex-col rounded-2xl border border-[#E7E3DA] bg-white p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F7F5F0] text-[#737A66] ring-1 ring-[#E7E3DA]">
                <UserCheck className="h-5 w-5" />
              </div>
              <h3 className="font-display mt-5 text-2xl font-semibold text-[#20211F]">
                Beard &amp; Grooming
              </h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-[#77766F]">
                Eleven beard styles spanning Clean Shave and Light Stubble to Short Boxed, Circle,
                Van Dyke, Balbo, Extended Goatee, and Full Groomed Beards—with maintenance intervals
                and haircut pairings.
              </p>
              <Link
                href="/catalogue/beards"
                className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#20211F] hover:text-[#737A66]"
              >
                Browse Beard Catalogue <ArrowRight className="h-3.5 w-3.5 text-[#B69A70]" />
              </Link>
            </article>

            <article className="flex flex-col rounded-2xl border border-[#E7E3DA] bg-white p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F7F5F0] text-[#737A66] ring-1 ring-[#E7E3DA]">
                <ClipboardList className="h-5 w-5" />
              </div>
              <h3 className="font-display mt-5 text-2xl font-semibold text-[#20211F]">
                Barber Reference Card
              </h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-[#77766F]">
                Eliminate miscommunication at the chair. Every saved recommendation compiles exact
                guard numbers, fade transitions, neckline instructions, and styling steps into a
                print-ready consultation sheet.
              </p>
              <Link
                href="/register"
                className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#20211F] hover:text-[#737A66]"
              >
                Create Your Reference Card <ArrowRight className="h-3.5 w-3.5 text-[#B69A70]" />
              </Link>
            </article>
          </div>
        </div>
      </section>

      {/* Privacy-First Technology */}
      <section className="border-t border-[#E7E3DA] bg-white py-16 lg:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#E7E3DA] bg-[#F7F5F0] px-3 py-1 text-xs font-semibold text-[#20211F]">
                <Lock className="h-3.5 w-3.5 text-[#737A66]" />
                Privacy-First Technology
              </div>
              <h2 className="font-display mt-3 text-3xl font-semibold text-[#20211F] sm:text-4xl">
                Built with explicit consent and strict personal data boundaries.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#77766F]">
                Uploaded portraits are personal data. All optional permissions start unchecked, EXIF
                metadata is stripped before transmission, and you can withdraw consent or erase your
                account anytime.
              </p>
              <Link
                href="/privacy"
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#20211F] hover:text-[#737A66]"
              >
                Read Privacy &amp; Consent Policy{" "}
                <ArrowRight className="h-4 w-4 text-[#B69A70]" />
              </Link>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
              {[
                {
                  title: "On-Device MediaPipe Vision",
                  desc: "Face detection, 478 landmarks, and hair segmentation run inside your browser using Apache-licensed WebAssembly.",
                },
                {
                  title: "Ephemeral Default Mode",
                  desc: "Cloud image storage defaults to off. Portraits are not uploaded to remote storage unless you explicitly opt in.",
                },
                {
                  title: "No Photos Sent to Gemini",
                  desc: "If configured, optional LLM explanations receive only non-identifying structured traits—never customer photographs.",
                },
                {
                  title: "Reliable Deletion & Withdrawal",
                  desc: "Withdraw processing consent or trigger full cascading account & asset deletion directly from Profile Settings.",
                },
              ].map((card) => (
                <div
                  key={card.title}
                  className="rounded-2xl border border-[#E7E3DA] bg-[#F7F5F0]/70 p-5"
                >
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-[#737A66]" />
                    <h3 className="text-sm font-semibold text-[#20211F]">{card.title}</h3>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#77766F]">{card.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-[#E7E3DA] bg-[#F7F5F0] py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <HelpCircle className="h-5 w-5 text-[#B69A70]" />
            <h2 className="font-display text-3xl font-semibold text-[#20211F]">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="mt-8 space-y-4">
            {FAQS.map((item) => (
              <div
                key={item.q}
                className="rounded-2xl border border-[#E7E3DA] bg-white p-5 sm:p-6"
              >
                <h3 className="text-sm font-semibold text-[#20211F]">{item.q}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#77766F]">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="border-t border-[#E7E3DA] bg-white py-14">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B69A70]">
            Your Face. Your Style. Your Confidence.
          </p>
          <h2 className="font-display mt-2 text-3xl font-semibold text-[#20211F] sm:text-4xl">
            Walk into your next appointment with complete clarity.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-[#77766F]">
            Explore curated hairstyles and beard pairings openly, or create an account to save
            analyses, colour previews, and Barber Reference Cards.
          </p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/register"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#242521] px-6 text-sm font-semibold text-white transition hover:bg-[#32342E]"
            >
              Start Your Style Analysis
              <ArrowRight className="h-4 w-4 text-[#B69A70]" />
            </Link>
            <Link
              href="/about"
              className="inline-flex h-12 items-center justify-center rounded-xl border border-[#E7E3DA] bg-[#F7F5F0] px-6 text-sm font-semibold text-[#20211F] transition hover:border-[#B69A70]"
            >
              Learn How It Works
            </Link>
          </div>
        </div>
      </section>
      </main>

      <PublicFooter />
    </div>
  );
}
