import Link from "next/link";
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  ClipboardList,
  HelpCircle,
  Lock,
  MessageSquareText,
  QrCode,
  Scale,
  Scissors,
  ShieldCheck,
  Sparkles,
  Star,
  UserCheck,
  Wand2,
} from "lucide-react";
import { PublicHeader } from "@/components/layout/PublicHeader";
import { PublicFooter } from "@/components/layout/PublicFooter";

const TRUST_BADGES = [
  "Ephemeral Privacy",
  "Live FLUX.2 AI",
  "90% Top-1 Accuracy",
  "WCAG AA Contrast",
];

const FEATURED_CELEBS = [
  {
    name: "Ryan Gosling",
    style: "Classic Side-Swept Taper",
    shape: "Oblong / Oval",
    image: "/celebrities/ryan-gosling.jpg",
    credit: "Raph_PH · CC BY 2.0",
  },
  {
    name: "Fawad Khan",
    style: "Regal Pompadour & Sculpted Beard",
    shape: "Oval / Diamond",
    image: "/celebrities/fawad-khan.jpg",
    credit: "Bollywood Hungama · CC BY 3.0",
  },
  {
    name: "Zendaya",
    style: "Voluminous Curtain Waves",
    shape: "Heart / Oval",
    image: "/celebrities/zendaya.jpg",
    credit: "Glenn Francis · CC BY-SA 4.0",
  },
  {
    name: "David Beckham",
    style: "Textured Quiff & Tight Taper",
    shape: "Square / Oval",
    image: "/celebrities/david-beckham.jpg",
    credit: "Doha Stadium Plus · CC BY 2.0",
  },
];

const FOUR_STEPS = [
  {
    step: "01",
    icon: Camera,
    title: "Ephemeral Face Scan",
    detail:
      "Browser-side MediaPipe extracts 478 landmarks locally with ±12° pose, distance, and lighting quality checks—zero unconsented uploads.",
  },
  {
    step: "02",
    icon: Scale,
    title: "Decision Engine & Coach",
    detail:
      "A 5-factor formula ranks styles with exact top length, fade height, beard pairing, hair tone, and personalized facial-feature coaching.",
  },
  {
    step: "03",
    icon: Wand2,
    title: "FLUX.2 & Celebrity Try-On",
    detail:
      "Compare Look A vs. Look B or transfer any of 20 celebrity hairstyles & beards onto your own portrait via multi-reference FLUX.2 Klein 4B.",
  },
  {
    step: "04",
    icon: QrCode,
    title: "Zero-PII QR Barber Card",
    detail:
      "Hand your barber a printable or QR-scannable blueprint with clipper guards, scissor specs, and a verbatim chair script—revocable anytime.",
  },
];

const FAQS = [
  {
    q: "Are my uploaded portraits ever used to train AI models?",
    a: "Never. Facial landmark extraction runs locally in your browser via WebAssembly, cloud image storage defaults to off (ephemeral mode), and generative FLUX.2 try-on requires separate per-session opt-in consent.",
  },
  {
    q: "How does Multi-Reference Celebrity Try-On work?",
    a: "When you opt in to external preview on /tryon, StyleSense AI sends your resized portrait (input_image_0) alongside a CC-licensed celebrity portrait (input_image_1) to Cloudflare FLUX.2 Klein 4B to transfer only the haircut and beard while preserving your facial identity.",
  },
  {
    q: "What is included on the Zero-PII QR Barber Card?",
    a: "Your shared /card/[shareToken] page shows only haircut geometry, clipper guard progression, top scissor technique, beard/mustache trim steps, and a 'Read This to Your Barber' script—never your email, account ID, or private portrait. You can revoke the link instantly.",
  },
  {
    q: "Does StyleSense AI support both men's and women's grooming?",
    a: "Yes. Both the 31-style curated catalogue and the 20-celebrity lookbook cover men's hair, beard pairings, and women's hairstyles across all six face shapes.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F7F5F0] text-[#20211F]">
      <PublicHeader />

      <main>
        {/* High-Impact Luxury Editorial Hero */}
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-10 sm:px-6 lg:pb-24 lg:pt-16">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#B69A70]/45 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#20211F]">
                <Sparkles className="h-3.5 w-3.5 text-[#7A6136]" aria-hidden="true" />
                <span>Your Face. Your Style. Your Confidence.</span>
              </div>

              <h1 className="font-display mt-5 text-4xl font-semibold tracking-tight text-[#20211F] sm:text-5xl lg:text-[3.25rem] lg:leading-[1.08]">
                Your Best Look Starts With{" "}
                <span className="italic text-[#565C4B]">Real Facial Geometry.</span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#5F5E57] sm:text-lg">
                An enterprise-grade AI Grooming Studio combining on-device MediaPipe face analysis,
                20-celebrity face-shape matching, live FLUX.2 virtual try-on, a multi-turn AI
                Stylist, and scannable QR Barber Execution Blueprints.
              </p>

              {/* Trust Badges */}
              <div className="mt-6 flex flex-wrap gap-2">
                {TRUST_BADGES.map((badge) => (
                  <span
                    key={badge}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E3DA] bg-white px-3 py-1 text-xs font-medium text-[#20211F]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#565C4B]" aria-hidden="true" />
                    {badge}
                  </span>
                ))}
              </div>

              {/* Primary CTAs */}
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/register"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#242521] px-6 text-sm font-semibold text-white transition hover:bg-[#32342E]"
                >
                  Start Free Analysis
                  <ArrowRight className="h-4 w-4 text-[#B69A70]" aria-hidden="true" />
                </Link>
                <Link
                  href="/catalogue/hairstyles"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-[#E7E3DA] bg-white px-6 text-sm font-semibold text-[#20211F] transition hover:border-[#B69A70]"
                >
                  <Scissors className="h-4 w-4 text-[#565C4B]" aria-hidden="true" />
                  Explore 31+ Styles
                </Link>
              </div>
            </div>

            {/* Rich Visual Studio Preview Card */}
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-3xl border border-[#32342E] bg-[#1E1F1C] p-6 text-[#F7F5F0] shadow-lg">
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#D7BE96]">
                      StyleSense Studio · v4.1
                    </p>
                    <p className="font-display mt-0.5 text-xl font-semibold text-white">
                      Consultation Blueprint
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#B69A70]/20 px-2.5 py-1 text-[11px] font-semibold text-[#E5CFA9]">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Ephemeral
                  </span>
                </div>

                {/* Face Geometry Ratios */}
                <div className="mt-4 grid grid-cols-3 gap-2.5">
                  <div className="rounded-xl border border-white/10 bg-[#262823] p-3">
                    <p className="text-[10px] uppercase tracking-wider text-[#B8B4AA]">Face Shape</p>
                    <p className="mt-1 font-display text-lg font-semibold text-white">Oval</p>
                    <p className="text-[10px] text-[#D7BE96]">90% Top-1</p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#262823] p-3">
                    <p className="text-[10px] uppercase tracking-wider text-[#B8B4AA]">L / W Ratio</p>
                    <p className="mt-1 font-mono text-base font-semibold text-white">1.38</p>
                    <p className="text-[10px] text-[#B8C4A4]">Balanced</p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#262823] p-3">
                    <p className="text-[10px] uppercase tracking-wider text-[#B8B4AA]">Jaw Taper</p>
                    <p className="mt-1 font-mono text-base font-semibold text-white">1.14</p>
                    <p className="text-[10px] text-[#B8C4A4]">Defined</p>
                  </div>
                </div>

                {/* Look A vs Look B Try-On Preview Strip */}
                <div className="mt-4 rounded-2xl border border-white/10 bg-[#262823] p-3.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-[#E5CFA9]">FLUX.2 Look A vs. Look B</span>
                    <span className="text-[#B8B4AA]">Multi-Ref Active</span>
                  </div>
                  <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-xl border border-[#B69A70]/45 bg-[#1E1F1C] p-2.5">
                      <p className="text-[10px] font-semibold uppercase text-[#D7BE96]">Look A · 94%</p>
                      <p className="mt-0.5 font-semibold text-white">Textured Crop</p>
                      <p className="text-[11px] text-[#B8B4AA]">Low drop taper · 3mm stubble</p>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-[#1E1F1C] p-2.5">
                      <p className="text-[10px] font-semibold uppercase text-[#B8B4AA]">Look B · 91%</p>
                      <p className="mt-0.5 font-semibold text-white">Side-Swept Taper</p>
                      <p className="text-[11px] text-[#B8B4AA]">#2–#4 scissor fade</p>
                    </div>
                  </div>
                </div>

                {/* Barber Blueprint Footer */}
                <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-[#B69A70]/35 bg-[#2A2C27] px-3.5 py-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#D7BE96]">
                      Zero-PII QR Barber Card
                    </p>
                    <p className="truncate text-xs text-white">
                      #1.5 low taper · 2.5&quot; point-cut top · crisp neckline
                    </p>
                  </div>
                  <QrCode className="h-8 w-8 shrink-0 text-[#E5CFA9]" aria-hidden="true" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5 Flagship Pillars Bento Showcase */}
        <section
          id="features"
          aria-labelledby="pillars-heading"
          className="border-y border-[#E7E3DA] bg-white py-16 lg:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#565C4B]">
                Five Flagship Capabilities
              </p>
              <h2
                id="pillars-heading"
                className="font-display mt-2 text-3xl font-semibold text-[#20211F] sm:text-4xl"
              >
                Built for Real Barbershop Decisions — Not Generic Filters
              </h2>
            </div>

            <div className="mt-10 grid gap-5 md:grid-cols-12">
              {/* Pillar 1: Ephemeral Face & Feature Coach */}
              <div className="flex flex-col justify-between rounded-3xl border border-[#E7E3DA] bg-[#FCFBF8] p-6 md:col-span-6">
                <div>
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#242521] text-[#D7BE96]">
                    <UserCheck className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="font-display mt-4 text-2xl font-semibold text-[#20211F]">
                    1. Ephemeral Face &amp; Feature Coach
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#5F5E57]">
                    Browser-side 478-landmark MediaPipe vision with ±12° pose/lighting validation,
                    6-frame live camera stabilization, soft Gaussian face-shape probabilities, and a
                    personalized &ldquo;How to Enhance Your Facial Features&rdquo; coach.
                  </p>
                </div>
                <p className="mt-4 text-xs font-semibold text-[#565C4B]">
                  100% Top-2 · 90% Top-1 on 30-case geometric benchmark
                </p>
              </div>

              {/* Pillar 2: 20-Celebrity Face-Match & Multi-Ref FLUX.2 */}
              <div className="flex flex-col justify-between rounded-3xl border border-[#32342E] bg-[#1E1F1C] p-6 text-[#F7F5F0] md:col-span-6">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B69A70]/20 px-3 py-1 text-[11px] font-semibold text-[#E5CFA9]">
                      <Star className="h-3.5 w-3.5" aria-hidden="true" />
                      New in v4
                    </span>
                    <span className="text-[11px] text-[#B8B4AA]">20 Global &amp; South Asian Icons</span>
                  </div>
                  <h3 className="font-display mt-3 text-2xl font-semibold text-white">
                    2. Celebrity Face-Match &amp; Multi-Ref FLUX.2 Try-On
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#C9C5BC]">
                    Match with celebrities sharing your exact face shape and transfer their haircut
                    &amp; beard onto your portrait via dual-image FLUX.2 Klein 4B.
                  </p>

                  <div className="mt-4 grid grid-cols-4 gap-2">
                    {FEATURED_CELEBS.map((c) => (
                      <div key={c.name} className="overflow-hidden rounded-xl border border-white/10 bg-[#262823]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={c.image}
                          alt={`${c.name} — ${c.style}`}
                          width={160}
                          height={160}
                          className="aspect-square w-full object-cover object-top"
                        />
                        <p className="truncate px-1.5 py-1 text-[10px] font-semibold text-white">
                          {c.name}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
                <p className="mt-3 text-[10px] text-[#B8B4AA]">
                  Wikimedia Commons CC-licensed portraits: Raph_PH, Bollywood Hungama, Glenn Francis,
                  Doha Stadium Plus.
                </p>
              </div>

              {/* Pillar 3: Look A vs Look B */}
              <div className="rounded-3xl border border-[#E7E3DA] bg-[#FCFBF8] p-6 md:col-span-4">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#242521] text-[#D7BE96]">
                  <Wand2 className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="font-display mt-4 text-xl font-semibold text-[#20211F]">
                  3. Look A vs. Look B Comparison
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#5F5E57]">
                  Generate two distinct hairstyle, beard, and tone combinations and swipe directly
                  between Original, Look A, and Look B before committing.
                </p>
              </div>

              {/* Pillar 4: Multi-Turn Grounded AI Stylist */}
              <div className="rounded-3xl border border-[#E7E3DA] bg-[#FCFBF8] p-6 md:col-span-4">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#242521] text-[#D7BE96]">
                  <MessageSquareText className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="font-display mt-4 text-xl font-semibold text-[#20211F]">
                  4. Multi-Turn Grounded AI Stylist
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#5F5E57]">
                  Consult an AI stylist grounded in your exact face ratios, hair texture, and saved
                  cards—with 1-click actions to draft a Barber Card or launch Try-On.
                </p>
              </div>

              {/* Pillar 5: Zero-PII QR Barber Blueprints */}
              <div className="rounded-3xl border border-[#E7E3DA] bg-[#FCFBF8] p-6 md:col-span-4">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#242521] text-[#D7BE96]">
                  <ClipboardList className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="font-display mt-4 text-xl font-semibold text-[#20211F]">
                  5. Zero-PII QR Barber Blueprints
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#5F5E57]">
                  Every recommendation outputs exact guard numbers, scissor techniques, a spoken
                  chair script, single-page print layout, and a revocable QR share link.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works in 4 Steps */}
        <section aria-labelledby="how-it-works-heading" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#565C4B]">
              How It Works
            </p>
            <h2
              id="how-it-works-heading"
              className="font-display mt-2 text-3xl font-semibold text-[#20211F] sm:text-4xl"
            >
              From Portrait to Chair Blueprint in Four Steps
            </h2>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {FOUR_STEPS.map(({ step, icon: Icon, title, detail }) => (
              <div
                key={step}
                className="flex flex-col rounded-2xl border border-[#E7E3DA] bg-white p-5 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-[#7A6136]">{step}</span>
                  <Icon className="h-5 w-5 text-[#565C4B]" aria-hidden="true" />
                </div>
                <h3 className="font-display mt-4 text-xl font-semibold text-[#20211F]">{title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-[#5F5E57]">{detail}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Privacy Promise Band */}
        <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-[#32342E] bg-[#1E1F1C] p-7 text-[#F7F5F0] sm:p-10 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#D7BE96]">
                <Lock className="h-4 w-4" aria-hidden="true" />
                Privacy-By-Architecture Promise
              </div>
              <h2 className="font-display mt-2 text-2xl font-semibold text-white sm:text-3xl">
                Your Photos Stay Yours. Ephemeral by Default.
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#C9C5BC]">
                Cloud storage starts unchecked, every external preview requires explicit per-session
                consent, shared QR Barber Cards contain zero personal identity, and one click
                permanently deletes your entire account.
              </p>
            </div>
            <Link
              href="/register"
              className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#D7BE96] px-6 text-sm font-semibold text-[#181917] transition hover:bg-[#E5CFA9]"
            >
              Launch Free Studio
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* Concise FAQ */}
        <section
          aria-labelledby="faq-heading"
          className="border-t border-[#E7E3DA] bg-white py-16"
        >
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#565C4B]">
              <HelpCircle className="h-4 w-4" aria-hidden="true" />
              Frequently Asked Questions
            </div>
            <h2
              id="faq-heading"
              className="font-display mt-2 text-3xl font-semibold text-[#20211F]"
            >
              Transparent Answers Before You Scan
            </h2>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {FAQS.map((item) => (
                <div
                  key={item.q}
                  className="rounded-2xl border border-[#E7E3DA] bg-[#FCFBF8] p-5"
                >
                  <h3 className="text-sm font-semibold text-[#20211F]">{item.q}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#5F5E57]">{item.a}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
