"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Camera,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  MessageSquareQuote,
  Scissors,
  Search,
  Sparkles,
  Star,
  Wand2,
} from "lucide-react";
import { BarberCardModal, type BarberCardStyle } from "@/components/ui/BarberCardModal";

interface CelebrityAttribution {
  author: string;
  license: string;
  sourceUrl: string;
}

interface CelebrityBlueprint {
  clipperGuards: string;
  topScissorTechnique: string;
  hairlineNapeDetails: string;
  beardMustacheTrim: string;
  stylingProducts: string;
  readThisToBarber: string;
}

interface CelebrityItem {
  slug: string;
  name: string;
  category: "actor" | "actress" | "athlete" | "music";
  genderFocus: "mens" | "womens" | "all";
  faceShapes: string[];
  imageUrl: string;
  imageAttribution: CelebrityAttribution;
  hairStyleName: string;
  hairLengthSize: string;
  hairSilhouette: string;
  beardStyle: string;
  mustacheStyle: string;
  hairColorTone: string;
  bestForTextures: string[];
  barberBlueprint: CelebrityBlueprint;
  matchScore: number;
  matchBadge: string | null;
  matchesFaceShape: boolean;
  whyItSuitsYou: string;
}

interface UserContext {
  faceShape: string | null;
  hairTexture: string | null;
  genderFocus: string | null;
  latestSessionId: string | null;
}

const FACE_SHAPE_OPTIONS = [
  { value: "", label: "All Shapes" },
  { value: "oval", label: "Oval" },
  { value: "round", label: "Round" },
  { value: "square", label: "Square" },
  { value: "heart", label: "Heart" },
  { value: "diamond", label: "Diamond" },
  { value: "oblong", label: "Oblong" },
];

const GENDER_OPTIONS = [
  { value: "all", label: "All Looks" },
  { value: "mens", label: "Men's" },
  { value: "womens", label: "Women's" },
];

function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function celebrityToBarberCardStyle(
  celeb: CelebrityItem,
  userContext: UserContext | null
): BarberCardStyle {
  return {
    name: `${celeb.name} — ${celeb.hairStyleName}`,
    category: celeb.genderFocus === "womens" ? "women_hair" : "men_hair",
    referenceImageUrl: celeb.imageUrl,
    maintenanceLevel: "medium",
    hairColorTone: celeb.hairColorTone,
    confirmedFaceShape: userContext?.faceShape ?? celeb.faceShapes[0] ?? null,
    hairCharacteristics: celeb.bestForTextures.join(", "),
    sessionId: userContext?.latestSessionId ?? null,
    barberSpec: {
      topStyle: celeb.hairSilhouette,
      topLength: celeb.hairLengthSize,
      sideStyle: celeb.barberBlueprint.clipperGuards,
      fadeType: celeb.barberBlueprint.hairlineNapeDetails,
      backStyle: celeb.barberBlueprint.hairlineNapeDetails,
      beardDetails:
        celeb.beardStyle !== "N/A"
          ? `${celeb.beardStyle} · Mustache: ${celeb.mustacheStyle}. ${celeb.barberBlueprint.beardMustacheTrim}`
          : undefined,
      stylingInstructions: celeb.barberBlueprint.stylingProducts,
    },
    barberBlueprint: {
      clipperGuardProgression: celeb.barberBlueprint.clipperGuards,
      topScissorTechnique: celeb.barberBlueprint.topScissorTechnique,
      hairlineAndNape: celeb.barberBlueprint.hairlineNapeDetails,
      beardAndMustacheTrim: celeb.barberBlueprint.beardMustacheTrim,
      readThisToBarber: celeb.barberBlueprint.readThisToBarber,
    },
  };
}

export default function CelebritiesPage() {
  const router = useRouter();
  const [celebrities, setCelebrities] = useState<CelebrityItem[]>([]);
  const [topMatches, setTopMatches] = useState<CelebrityItem[]>([]);
  const [userContext, setUserContext] = useState<UserContext | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [genderFilter, setGenderFilter] = useState<string>("all");
  const [faceShapeFilter, setFaceShapeFilter] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [expandedSlug, setExpandedSlug] = useState<string | null>(null);
  const [activeBarberCard, setActiveBarberCard] = useState<BarberCardStyle | null>(null);

  const fetchCelebrities = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (genderFilter && genderFilter !== "all") params.set("genderFocus", genderFilter);
      if (faceShapeFilter) params.set("faceShape", faceShapeFilter);
      if (searchQuery.trim()) params.set("search", searchQuery.trim());

      const qs = params.toString();
      const res = await fetch(`/api/celebrities${qs ? `?${qs}` : ""}`, { cache: "no-store" });
      if (!res.ok) {
        throw new Error("Unable to load celebrity lookbook.");
      }
      const data = await res.json();
      setCelebrities(data.celebrities ?? []);
      setTopMatches(data.topMatches ?? []);
      setUserContext(data.userContext ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load celebrity lookbook.");
    } finally {
      setLoading(false);
    }
  }, [genderFilter, faceShapeFilter, searchQuery]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchCelebrities();
    }, 150);
    return () => clearTimeout(timer);
  }, [fetchCelebrities]);

  const handleTryCelebrityLook = (slug: string) => {
    if (userContext?.latestSessionId) {
      router.push(`/tryon/${userContext.latestSessionId}?celebrity=${encodeURIComponent(slug)}`);
    } else {
      router.push(`/analyze`);
    }
  };

  const showingFiltered = useMemo(
    () => Boolean(faceShapeFilter || genderFilter !== "all" || searchQuery.trim()),
    [faceShapeFilter, genderFilter, searchQuery]
  );

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      {/* Editorial Hero Header */}
      <section className="overflow-hidden rounded-3xl border border-[#2F312B] bg-[#1E1F1C] p-6 text-[#F7F5F0] shadow-sm sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#B69A70]/40 bg-[#B69A70]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D7BE96]">
              <Star className="h-3.5 w-3.5" aria-hidden="true" />
              Celebrity Lookbook &amp; Face-Match Studio
            </div>
            <h1 className="font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Iconic Hair &amp; Beard Blueprints Matched to Your Face
            </h1>
            <p className="text-sm leading-relaxed text-[#C9C5BC]">
              Explore 20 curated global and South Asian grooming references with verified proportions,
              step-by-step barber execution blueprints, and multi-reference AI Virtual Try-On that
              transfers the celebrity&apos;s haircut and beard onto your own face.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {userContext?.faceShape ? (
              <div className="rounded-2xl border border-[#B69A70]/35 bg-[#2A2C27] px-4 py-3 text-left">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#D7BE96]">
                  Your Detected Profile
                </p>
                <p className="mt-0.5 text-sm font-semibold text-white">
                  {capitalize(userContext.faceShape)} Face
                  {userContext.hairTexture ? ` · ${capitalize(userContext.hairTexture)} Hair` : ""}
                </p>
              </div>
            ) : (
              <Link
                href="/analyze"
                className="inline-flex items-center gap-2 rounded-xl bg-[#B69A70] px-4 py-2.5 text-sm font-semibold text-[#1E1F1C] transition hover:bg-[#C8AE86]"
              >
                <Camera className="h-4 w-4" aria-hidden="true" />
                Run Face Scan for Personal Matches
              </Link>
            )}
          </div>
        </div>

        {/* Matched to Your Face Shape Hero Strip */}
        {!loading && topMatches.length > 0 && !showingFiltered && (
          <div className="mt-7 border-t border-[#32342E] pt-6">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#D7BE96]" aria-hidden="true" />
                <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#D7BE96]">
                  Top Matches for Your {capitalize(userContext?.faceShape || "")} Face
                </h2>
              </div>
              <span className="text-xs text-[#A9A69D]">
                Ranked by face-shape harmony &amp; hair texture fit
              </span>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {topMatches.map((celeb) => (
                <div
                  key={`hero-${celeb.slug}`}
                  className="flex flex-col justify-between rounded-2xl border border-[#353730] bg-[#262823] p-4 transition hover:border-[#B69A70]/60"
                >
                  <div className="flex items-center gap-3.5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={celeb.imageUrl}
                      alt={`${celeb.name} — ${celeb.hairStyleName}`}
                      className="h-16 w-16 shrink-0 rounded-xl border border-[#3E4038] object-cover object-top"
                    />
                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#B69A70]/20 px-2 py-0.5 text-[10px] font-semibold text-[#E5CFA9]">
                        {celeb.matchScore}% Match
                      </span>
                      <p className="mt-1 truncate font-display text-base font-semibold text-white">
                        {celeb.name}
                      </p>
                      <p className="truncate text-xs text-[#C9C5BC]">{celeb.hairStyleName}</p>
                    </div>
                  </div>

                  <div className="mt-4 flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleTryCelebrityLook(celeb.slug)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#B69A70] px-3 py-2 text-xs font-semibold text-[#1E1F1C] transition hover:bg-[#C8AE86]"
                    >
                      <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Try On Me
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveBarberCard(celebrityToBarberCardStyle(celeb, userContext))}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#44463E] bg-[#2F312B] px-3 py-2 text-xs font-medium text-[#F7F5F0] transition hover:border-[#B69A70]"
                    >
                      <Scissors className="h-3.5 w-3.5" aria-hidden="true" />
                      Blueprint
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Filters & Search Bar */}
      <section className="rounded-2xl border border-[#E7E3DA] bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          {/* Gender Focus Tabs */}
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by grooming category">
            {GENDER_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setGenderFilter(opt.value)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  genderFilter === opt.value
                    ? "bg-[#242521] text-white"
                    : "border border-[#E7E3DA] bg-[#FCFBF8] text-[#5F5E57] hover:border-[#B69A70] hover:text-[#20211F]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative w-full lg:w-72">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5F5E57]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search celebrity, fade, beard..."
              aria-label="Search celebrity looks"
              className="w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] py-2 pl-9 pr-3 text-sm text-[#20211F] placeholder:text-[#7A7870] focus:border-[#565C4B] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {/* Face Shape Filter Pills */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[#F0ECE4] pt-3">
          <span className="mr-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5F5E57]">
            Face Shape:
          </span>
          {FACE_SHAPE_OPTIONS.map((opt) => (
            <button
              key={opt.value || "all"}
              type="button"
              onClick={() => setFaceShapeFilter(opt.value)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                faceShapeFilter === opt.value
                  ? "bg-[#565C4B] text-white"
                  : "bg-[#F7F5F0] text-[#4E4E48] hover:bg-[#EBE6DC]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </section>

      {/* Error State */}
      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* Loading Skeleton */}
      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-[460px] animate-pulse rounded-2xl border border-[#E7E3DA] bg-white p-4"
            >
              <div className="h-60 rounded-xl bg-[#ECE8DF]" />
              <div className="mt-4 h-5 w-2/3 rounded bg-[#ECE8DF]" />
              <div className="mt-2 h-4 w-1/2 rounded bg-[#F2EFE8]" />
              <div className="mt-4 h-16 rounded-xl bg-[#F2EFE8]" />
            </div>
          ))}
        </div>
      ) : celebrities.length === 0 ? (
        <div className="rounded-2xl border border-[#E7E3DA] bg-white p-10 text-center">
          <p className="font-display text-lg font-semibold text-[#20211F]">
            No celebrity looks match your current filters.
          </p>
          <p className="mt-1 text-sm text-[#5F5E57]">
            Try clearing the search query or selecting &quot;All Shapes&quot;.
          </p>
          <button
            type="button"
            onClick={() => {
              setGenderFilter("all");
              setFaceShapeFilter("");
              setSearchQuery("");
            }}
            className="mt-4 rounded-xl bg-[#242521] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#3A3C35]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <section aria-label="Celebrity Lookbook Gallery">
          <div className="mb-3 flex items-center justify-between text-xs text-[#5F5E57]">
            <span>
              Showing <strong className="text-[#20211F]">{celebrities.length}</strong> curated
              celebrity looks
            </span>
            <span>All portraits Wikimedia Commons CC-licensed</span>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {celebrities.map((celeb) => {
              const isExpanded = expandedSlug === celeb.slug;
              return (
                <article
                  key={celeb.slug}
                  className="flex flex-col overflow-hidden rounded-2xl border border-[#E7E3DA] bg-white shadow-xs transition hover:border-[#B69A70]/70 hover:shadow-md"
                >
                  {/* Portrait & Match Badge */}
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#242521]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={celeb.imageUrl}
                      alt={`${celeb.name} — ${celeb.hairStyleName}`}
                      loading="lazy"
                      className="h-full w-full object-cover object-top"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-3.5 pt-10">
                      <div className="flex items-end justify-between gap-2">
                        <div>
                          <h2 className="font-display text-xl font-semibold leading-tight text-white">
                            {celeb.name}
                          </h2>
                          <p className="text-xs font-medium text-[#E7E3DA]">
                            {celeb.hairStyleName}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white backdrop-blur-sm">
                          {celeb.category}
                        </span>
                      </div>
                    </div>

                    {celeb.matchBadge && (
                      <div className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#1E1F1C]/90 px-2.5 py-1 text-[11px] font-semibold text-[#E5CFA9] ring-1 ring-[#B69A70]/60 backdrop-blur-sm">
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        {celeb.matchBadge} · {celeb.matchScore}%
                      </div>
                    )}
                  </div>

                  {/* Attribution Caption */}
                  <div className="flex items-center justify-between gap-2 border-b border-[#F0ECE4] bg-[#FCFBF8] px-4 py-1.5 text-[10px] text-[#5F5E57]">
                    <span className="truncate" title={`${celeb.imageAttribution.author} (${celeb.imageAttribution.license})`}>
                      Photo: {celeb.imageAttribution.author} · {celeb.imageAttribution.license}
                    </span>
                    <a
                      href={celeb.imageAttribution.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center gap-0.5 font-medium text-[#565C4B] hover:underline"
                    >
                      Source
                      <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                    </a>
                  </div>

                  {/* Specs & Tags */}
                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex flex-wrap gap-1.5">
                      {celeb.faceShapes.map((shape) => (
                        <span
                          key={shape}
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                            userContext?.faceShape === shape
                              ? "bg-[#565C4B] text-white"
                              : "bg-[#F7F5F0] text-[#4E4E48]"
                          }`}
                        >
                          {capitalize(shape)}
                        </span>
                      ))}
                      <span className="rounded-full bg-[#F2ECE0] px-2.5 py-0.5 text-[11px] font-medium text-[#6C5839]">
                        {celeb.matchScore}% Fit
                      </span>
                    </div>

                    <dl className="mt-3 space-y-1.5 text-xs text-[#4E4E48]">
                      <div className="flex justify-between gap-2">
                        <dt className="font-medium text-[#5F5E57]">Length / Size:</dt>
                        <dd className="text-right font-medium text-[#20211F]">{celeb.hairLengthSize}</dd>
                      </div>
                      {celeb.beardStyle !== "N/A" && (
                        <div className="flex justify-between gap-2">
                          <dt className="font-medium text-[#5F5E57]">Beard &amp; Mustache:</dt>
                          <dd className="text-right font-medium text-[#20211F]">{celeb.beardStyle}</dd>
                        </div>
                      )}
                      <div className="flex justify-between gap-2">
                        <dt className="font-medium text-[#5F5E57]">Color Tone:</dt>
                        <dd className="text-right font-medium text-[#20211F]">{celeb.hairColorTone}</dd>
                      </div>
                    </dl>

                    <p className="mt-3 text-xs leading-relaxed text-[#5F5E57]">
                      {celeb.whyItSuitsYou}
                    </p>

                    {/* Expandable Barber Cutting Guide */}
                    <div className="mt-3 border-t border-[#F0ECE4] pt-3">
                      <button
                        type="button"
                        onClick={() => setExpandedSlug(isExpanded ? null : celeb.slug)}
                        aria-expanded={isExpanded}
                        className="flex w-full items-center justify-between text-xs font-semibold text-[#20211F] hover:text-[#565C4B]"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <Scissors className="h-3.5 w-3.5 text-[#565C4B]" aria-hidden="true" />
                          Step-by-Step Barber Cutting Guide
                        </span>
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>

                      {isExpanded && (
                        <div className="mt-3 space-y-2.5 rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] p-3 text-xs text-[#3C3D38]">
                          <div>
                            <p className="font-semibold text-[#20211F]">Clipper Guards / Sides</p>
                            <p>{celeb.barberBlueprint.clipperGuards}</p>
                          </div>
                          <div>
                            <p className="font-semibold text-[#20211F]">Top Scissor Technique</p>
                            <p>{celeb.barberBlueprint.topScissorTechnique}</p>
                          </div>
                          <div>
                            <p className="font-semibold text-[#20211F]">Hairline &amp; Nape</p>
                            <p>{celeb.barberBlueprint.hairlineNapeDetails}</p>
                          </div>
                          <div>
                            <p className="font-semibold text-[#20211F]">Beard / Finishing</p>
                            <p>{celeb.barberBlueprint.beardMustacheTrim}</p>
                          </div>
                          <div>
                            <p className="font-semibold text-[#20211F]">Styling Products</p>
                            <p>{celeb.barberBlueprint.stylingProducts}</p>
                          </div>
                          <div className="rounded-lg border border-[#B69A70]/40 bg-[#F7F3EA] p-2.5">
                            <p className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[#6C5839]">
                              <MessageSquareQuote className="h-3 w-3" aria-hidden="true" />
                              Read This to Your Barber
                            </p>
                            <p className="mt-1 italic text-[#20211F]">
                              &ldquo;{celeb.barberBlueprint.readThisToBarber}&rdquo;
                            </p>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Action Buttons */}
                    <div className="mt-auto grid grid-cols-1 gap-2 pt-4 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => handleTryCelebrityLook(celeb.slug)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#242521] px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-[#3A3C35]"
                      >
                        <Wand2 className="h-3.5 w-3.5 text-[#D7BE96]" aria-hidden="true" />
                        Try This Look On Me
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setActiveBarberCard(celebrityToBarberCardStyle(celeb, userContext))
                        }
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D8D3C8] bg-white px-3 py-2.5 text-xs font-semibold text-[#20211F] transition hover:border-[#B69A70] hover:bg-[#FCFBF8]"
                      >
                        <Scissors className="h-3.5 w-3.5 text-[#565C4B]" aria-hidden="true" />
                        Save Barber Card
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Barber Card Modal (Save, Print, Zero-PII QR Share) */}
      <BarberCardModal style={activeBarberCard} onClose={() => setActiveBarberCard(null)} />
    </div>
  );
}
