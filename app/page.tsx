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
} from "lucide-react";

const FAQS = [
  {
    q: "Are StyleSense AI recommendations guaranteed to look identical on me?",
    a: "No. Recommendations and previews are structured grooming guidance—not guaranteed predictions of personal appearance. Real results depend on your hair growth pattern, cowlicks, hairline, and your barber or stylist's technique.",
  },
  {
    q: "Are my photos sent to AI companies to train models?",
    a: "No. Facial landmark extraction and hair segmentation run locally inside your browser using open-source MediaPipe WebAssembly. We never send your photographs to Gemini Free Tier, and we never use uploaded photos to train models without separate explicit permission.",
  },
  {
    q: "Do I have to store my photo to get recommendations?",
    a: "No. Storing your portrait for history is optional. You can also delete individual analyses or your entire account at any time from your dashboard settings.",
  },
  {
    q: "Does StyleSense AI work for both men and women?",
    a: "Yes. StyleSense AI includes dedicated men's hairstyle, women's hairstyle, and beard recommendation catalogues—without forcing unnecessary gender assumptions.",
  },
  {
    q: "How does Virtual Try-On work?",
    a: "Instant hair-colour preview runs directly in your browser using MediaPipe hair segmentation and canvas blending with zero API quota. Generative hairstyle/beard editing is kept behind a provider-independent experimental interface and disabled unless explicitly configured.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen overflow-x-hidden bg-[#FAF9F6] text-stone-900">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-[#FAF9F6]/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-stone-900 text-teal-400">
              <Sparkles className="h-5 w-5" />
            </div>
            <span className="text-base font-bold tracking-tight text-stone-900">
              StyleSense AI
            </span>
          </Link>

          <nav className="flex items-center gap-2 sm:gap-5" aria-label="Public navigation">
            <a
              href="#features"
              className="hidden text-sm font-medium text-stone-600 transition hover:text-stone-900 md:inline-block"
            >
              Features
            </a>
            <Link
              href="/catalogue/hairstyles"
              className="hidden text-sm font-medium text-stone-600 transition hover:text-stone-900 sm:inline-block"
            >
              Catalogue
            </Link>
            <Link
              href="/about"
              className="hidden text-sm font-medium text-stone-600 transition hover:text-stone-900 md:inline-block"
            >
              About
            </Link>
            <Link
              href="/contact"
              className="hidden text-sm font-medium text-stone-600 transition hover:text-stone-900 lg:inline-block"
            >
              Contact
            </Link>
            <Link
              href="/login"
              className="rounded-lg px-3 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-200/60"
            >
              Log In
            </Link>
            <Link
              href="/register"
              className="rounded-lg bg-stone-900 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-stone-800"
            >
              Get Started
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-800/15 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-900">
              <Sparkles className="h-3.5 w-3.5 text-teal-700" />
              Your Face. Your Style. Your Confidence.
            </div>

            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-stone-900 sm:text-5xl sm:leading-[1.12]">
              Personal hairstyle &amp; beard guidance built on{" "}
              <span className="text-teal-800">real facial proportions.</span>
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-stone-600 sm:text-lg">
              StyleSense AI combines browser-side facial landmark analysis, transparent weighted
              matching, hair-colour preview, and a printable Barber &amp; Salon Reference Card—so
              you walk into your next appointment with clarity instead of guesswork.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/register"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-stone-900 px-6 py-3.5 text-sm font-semibold text-white shadow-xs transition hover:bg-stone-800"
              >
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#features"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-6 py-3.5 text-sm font-semibold text-stone-800 transition hover:bg-stone-100"
              >
                <Scissors className="h-4 w-4 text-teal-800" />
                Explore Features
              </a>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-stone-500">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-teal-700" />
                Men&apos;s Hair &amp; Beards + Women&apos;s Hairstyles
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-teal-700" />
                Browser-Side Computer Vision
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-teal-700" />
                Granular Consent &amp; Deletion
              </span>
            </div>

            <p className="mt-4 text-xs text-stone-500">
              Note: StyleSense AI provides grooming guidance and visual estimates—not guaranteed
              predictions of personal appearance.
            </p>
          </div>

          {/* Product Preview Card */}
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-md">
              <div className="flex items-center justify-between bg-stone-900 px-5 py-3.5 text-white">
                <span className="text-xs font-semibold tracking-wider uppercase text-teal-300">
                  Barber &amp; Salon Reference Card
                </span>
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-stone-200">
                  Sample Preview
                </span>
              </div>
              <div className="space-y-4 p-5">
                <div className="flex items-center justify-between rounded-xl bg-stone-50 p-3.5 ring-1 ring-stone-200">
                  <div>
                    <p className="text-xs font-medium text-stone-500">Confirmed Profile</p>
                    <p className="text-sm font-bold text-stone-900">
                      Oval · Wavy · Medium Density
                    </p>
                  </div>
                  <span className="rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-bold text-teal-900">
                    Top Match
                  </span>
                </div>

                <div>
                  <h2 className="text-base font-bold text-stone-900">
                    Textured Crop with Mid Fade
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-stone-600">
                    Balanced facial proportions pair cleanly with point-cut texture on top and a
                    mid fade that keeps daily styling under 3 minutes.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-lg border border-stone-200 p-2.5">
                    <p className="font-semibold text-stone-800">Top</p>
                    <p className="text-stone-500">1.5–2.5 in, point-cut</p>
                  </div>
                  <div className="rounded-lg border border-stone-200 p-2.5">
                    <p className="font-semibold text-stone-800">Sides</p>
                    <p className="text-stone-500">Mid fade (#0 to #2)</p>
                  </div>
                  <div className="rounded-lg border border-stone-200 p-2.5">
                    <p className="font-semibold text-stone-800">Beard Pairing</p>
                    <p className="text-stone-500">Heavy Stubble (4 mm)</p>
                  </div>
                  <div className="rounded-lg border border-stone-200 p-2.5">
                    <p className="font-semibold text-stone-800">Maintenance</p>
                    <p className="text-stone-500">Low · Matte clay</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="border-t border-stone-200 bg-white py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-800">
              How It Works
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
              Four structured steps from portrait to barber chair
            </h2>
            <p className="mt-2 text-sm text-stone-600">
              You stay in control at every stage—review measurements, adjust uncertain traits, and
              see exactly why each style was ranked.
            </p>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Camera,
                title: "1. Photo & Consent",
                desc: "Upload or capture a front-facing photo. EXIF/GPS metadata is stripped locally, and storage or preview permissions are separate.",
              },
              {
                icon: Sliders,
                title: "2. Facial & Hair Review",
                desc: "MediaPipe extracts 478 landmarks in your browser. Review facial ratios, analysis quality indicators, and confirm hair traits.",
              },
              {
                icon: Scissors,
                title: "3. Ranked Recommendations",
                desc: "Transparent 5-factor scoring ranks hairstyles and beard styles with plain-language explanations and maintenance trade-offs.",
              },
              {
                icon: ClipboardList,
                title: "4. Preview & Barber Card",
                desc: "Preview hair colours in-browser, compare top picks side-by-side, and print or copy a Barber Reference Card.",
              },
            ].map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="rounded-2xl border border-stone-200 bg-[#FAF9F6] p-5"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-stone-900 text-teal-400">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-sm font-bold text-stone-900">{title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-stone-600">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Core Features: Hairstyles, Beards, Virtual Try-On */}
      <section id="features" className="border-t border-stone-200 bg-[#FAF9F6] py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-800">
              Platform Capabilities
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
              Explainable grooming intelligence—never black-box guesswork
            </h2>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {/* Hairstyle Recommendations */}
            <div className="rounded-2xl border border-stone-200 bg-white p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-800">
                <Scissors className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-stone-900">
                Hairstyle Recommendations
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-stone-600">
                Covers short, medium, long, straight, wavy, curly, coily, classic, modern, and
                professional cuts for both men and women. Ranked using transparent weights: face
                proportions (30%), texture (25%), length &amp; density (20%), maintenance (15%), and
                personal style (10%).
              </p>
              <Link
                href="/catalogue/hairstyles"
                className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-teal-800 hover:underline"
              >
                Explore Hairstyle Catalogue <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Beard Recommendations */}
            <div className="rounded-2xl border border-stone-200 bg-white p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-800">
                <UserCheck className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-stone-900">
                Beard Recommendations &amp; Pairings
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-stone-600">
                From Clean Shave and Light Stubble to Short Boxed Beard, Goatee, Van Dyke, Circle
                Beard, Balbo, Extended Goatee, and Full Beard—each with grooming frequency,
                hairstyle pairing tips, and realistic growth-density considerations.
              </p>
              <Link
                href="/catalogue/beards"
                className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-teal-800 hover:underline"
              >
                Explore Beard Catalogue <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Virtual Try-On */}
            <div className="rounded-2xl border border-stone-200 bg-white p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-800">
                <Eye className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-stone-900">
                Virtual Try-On Architecture
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-stone-600">
                Instant browser-based hair-colour preview uses MediaPipe hair segmentation and
                interactive before/after comparison with adjustable intensity. Generative
                hairstyle/beard editing sits behind a provider-independent experimental interface
                so future models can be enabled safely.
              </p>
              <span className="mt-4 inline-block rounded-md bg-stone-100 px-2.5 py-1 text-[11px] font-medium text-stone-600">
                Colour preview ≠ full haircut transformation
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Privacy & Security */}
      <section className="border-t border-stone-200 bg-white py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="inline-flex items-center gap-2 rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold text-stone-800">
                <Lock className="h-3.5 w-3.5 text-teal-800" />
                Privacy-First Engineering
              </div>
              <h2 className="mt-3 text-2xl font-bold tracking-tight text-stone-900">
                Your face is personal data. We treat it that way.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-stone-600">
                Every photo upload strips EXIF/GPS metadata before transmission, isolates data per
                authenticated user, and separates analysis consent from optional photo storage.
              </p>
              <Link
                href="/privacy"
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-teal-800 hover:underline"
              >
                Read Full Privacy Policy <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
              {[
                {
                  title: "On-Device Landmarks",
                  desc: "Face detection and 478-point landmark extraction run inside your browser via WebAssembly.",
                },
                {
                  title: "4-Part Granular Consent",
                  desc: "Storage, external generative preview, and academic evaluation are separate optional toggles.",
                },
                {
                  title: "Zero Model Training",
                  desc: "User photographs are never sent to Gemini Free Tier or used for model training without separate consent.",
                },
                {
                  title: "One-Click Deletion",
                  desc: "Delete any individual analysis or permanently erase your account and associated records anytime.",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-xl border border-stone-200 bg-[#FAF9F6] p-4"
                >
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-teal-800" />
                    <h3 className="text-sm font-bold text-stone-900">{item.title}</h3>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-stone-600">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-stone-200 bg-[#FAF9F6] py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-teal-800" />
            <h2 className="text-2xl font-bold tracking-tight text-stone-900">
              Frequently Asked Questions
            </h2>
          </div>
          <div className="mt-8 space-y-4">
            {FAQS.map((item) => (
              <div
                key={item.q}
                className="rounded-2xl border border-stone-200 bg-white p-5"
              >
                <h3 className="text-sm font-bold text-stone-900">{item.q}</h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-600">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-stone-200 bg-stone-900 py-10 text-stone-300">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6">
          <div>
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Sparkles className="h-4 w-4 text-teal-400" />
              StyleSense AI
            </div>
            <p className="mt-1 text-xs text-stone-400">
              Your Face. Your Style. Your Confidence. Recommendations are guidance only.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs font-medium">
            <Link href="/about" className="transition hover:text-white">
              About
            </Link>
            <Link href="/contact" className="transition hover:text-white">
              Contact
            </Link>
            <Link href="/catalogue/hairstyles" className="transition hover:text-white">
              Hairstyles
            </Link>
            <Link href="/catalogue/beards" className="transition hover:text-white">
              Beards
            </Link>
            <Link href="/privacy" className="transition hover:text-white">
              Privacy Policy
            </Link>
            <Link href="/terms" className="transition hover:text-white">
              Terms &amp; Conditions
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
