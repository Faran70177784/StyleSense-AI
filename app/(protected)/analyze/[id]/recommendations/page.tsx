"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  ClipboardList,
  Scale,
  Sliders,
  Sparkles,
  Star,
  Wand2,
  X,
} from "lucide-react";
import { BarberCardModal, type BarberCardStyle } from "@/components/ui/BarberCardModal";
import { FeedbackWidget } from "@/components/ui/FeedbackWidget";
import { AnalysisStepper } from "@/components/ui/AnalysisStepper";
import type { IBarberExecutionBlueprint } from "@/models/BarberCard";
import type { IFaceEnhancementCoach, IStyleDecisionSummary } from "@/models/Recommendation";
import type { IBarberSpec } from "@/models/Style";

interface ScoreBreakdown {
  faceShape: number;
  hairTexture: number;
  lengthAndDensity: number;
  maintenance: number;
  vibeAndPairing: number;
}

interface SessionProfileSummary {
  faceShape: string;
  secondaryFaceShape?: string;
  faceConfidencePct?: number;
  secondaryConfidencePct?: number;
  hairTexture: string;
  hairLength: string;
  hairDensity: string;
  maintenanceLevel: string;
  styleVibe: string;
}

interface RecItem {
  rank: number;
  styleId: string;
  slug: string;
  name: string;
  category: string;
  referenceImageUrl: string;
  maintenanceLevel: string;
  matchScore: number;
  scoreBreakdown?: ScoreBreakdown;
  explanation: string;
  limitationsNote?: string | null;
  compatibleWithSelectedHairstyle?: boolean;
  barberCard: IBarberSpec;
  decisionSummary?: IStyleDecisionSummary;
  barberBlueprint?: IBarberExecutionBlueprint;
}

interface MatchedCelebrityCard {
  slug: string;
  name: string;
  imageUrl: string;
  hairStyleName: string;
  beardStyle: string;
  matchScore: number | null;
}

export default function RecommendationsPage() {
  const params = useParams<{ id: string }>();
  const sessionId = params.id;

  const [category, setCategory] = useState<"men_hair" | "women_hair">("men_hair");
  const [profileSummary, setProfileSummary] = useState<SessionProfileSummary | null>(null);
  const [faceCoach, setFaceCoach] = useState<IFaceEnhancementCoach | null>(null);
  const [hairRecs, setHairRecs] = useState<RecItem[]>([]);
  const [beardRecs, setBeardRecs] = useState<RecItem[]>([]);
  const [matchedCelebrities, setMatchedCelebrities] = useState<MatchedCelebrityCard[]>([]);
  const [explanationSource, setExplanationSource] = useState("");
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [showCompare, setShowCompare] = useState(false);
  const [activeCard, setActiveCard] = useState<BarberCardStyle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function generateRecommendations(targetCat: "men_hair" | "women_hair") {
    setLoading(true);
    setError("");
    try {
      const hairRes = await fetch("/api/recommendations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, category: targetCat }),
      });
      const hairData = await hairRes.json();
      if (!hairRes.ok) throw new Error(hairData.error || "Could not generate recommendations.");

      setHairRecs(hairData.items || []);
      setProfileSummary(hairData.profile || null);
      setFaceCoach(hairData.faceEnhancementCoach || null);
      setExplanationSource(hairData.explanationSource || "deterministic_fallback");

      if (hairData.profile?.faceShape) {
        const celebGender = targetCat === "women_hair" ? "womens" : "mens";
        fetch(
          `/api/celebrities?faceShape=${encodeURIComponent(hairData.profile.faceShape)}&genderFocus=${celebGender}`
        )
          .then((r) => (r.ok ? r.json() : null))
          .then((cData) => {
            if (cData?.celebrities) {
              setMatchedCelebrities(cData.celebrities.slice(0, 4));
            }
          })
          .catch(() => {});
      }

      if (targetCat === "men_hair") {
        const topHairId = hairData.items?.[0]?.styleId;
        const beardRes = await fetch("/api/recommendations/beards", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId, selectedHairstyleId: topHairId }),
        });
        if (beardRes.ok) {
          const beardData = await beardRes.json();
          setBeardRecs(beardData.items || []);
        }
      } else {
        setBeardRecs([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Recommendation generation failed.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    generateRecommendations(category);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId, category]);

  useEffect(() => {
    if (!showCompare) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowCompare(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showCompare]);

  async function handleSave(styleId: string) {
    const res = await fetch("/api/saved", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ styleId, sessionId }),
    });
    if (res.ok) {
      setSavedIds((prev) => new Set(prev).add(styleId));
    }
  }

  function toggleCompare(styleId: string) {
    setCompareIds((prev) => {
      if (prev.includes(styleId)) return prev.filter((id) => id !== styleId);
      if (prev.length >= 2) return [prev[1], styleId];
      return [...prev, styleId];
    });
  }

  const comparedItems = hairRecs.filter((r) => compareIds.includes(r.styleId));
  const traitLine = profileSummary
    ? `${profileSummary.hairTexture} texture · ${profileSummary.hairLength} length · ${profileSummary.hairDensity} density`
    : undefined;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <AnalysisStepper currentStep={3} sessionId={sessionId} />

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Link
            href={`/analyze/${sessionId}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5F5E57] hover:text-[#20211F]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Face &amp; Hair Profile
          </Link>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[#20211F]">
            Personalized Style Recommendations
          </h1>
          {explanationSource && (
            <p className="mt-0.5 text-xs text-[#5F5E57]">
              Explanation engine:{" "}
              <span className="font-semibold text-[#737A66]">
                {explanationSource === "llm_grounded"
                  ? "Grounded Gemini Style Explanations"
                  : "Weighted Consultation Reasoning (Deterministic Engine)"}
              </span>
            </p>
          )}
        </div>

        <div className="inline-flex gap-1 rounded-full border border-[#E7E3DA] bg-white p-1">
          <button
            type="button"
            onClick={() => setCategory("men_hair")}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
              category === "men_hair"
                ? "bg-[#242521] text-[#F7F5F0]"
                : "text-[#5F5E57] hover:bg-[#F7F5F0] hover:text-[#20211F]"
            }`}
          >
            Men&apos;s Hair &amp; Beard
          </button>
          <button
            type="button"
            onClick={() => setCategory("women_hair")}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
              category === "women_hair"
                ? "bg-[#242521] text-[#F7F5F0]"
                : "text-[#5F5E57] hover:bg-[#F7F5F0] hover:text-[#20211F]"
            }`}
          >
            Women&apos;s Hairstyles
          </button>
        </div>
      </div>

      {/* Post-Analysis Dual-Mode Try-On Entry (Automatic AI vs. Manual Custom Studio) */}
      {!loading && hairRecs.length > 0 && (
        <section
          aria-label="Choose Try-On Mode"
          className="grid gap-4 rounded-3xl border border-[#32342E] bg-[#1E1F1C] p-5 text-[#F7F5F0] shadow-xs md:grid-cols-2 sm:p-6"
        >
          <div className="flex flex-col justify-between rounded-2xl border border-[#B69A70]/50 bg-[#262823] p-5">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B69A70]/20 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#E5CFA9]">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                Automatic AI Mode · #1 Predicted
              </span>
              <h2 className="font-display mt-2 text-2xl font-semibold text-white">
                Auto-Predict &amp; Apply Best Look
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#C9C5BC]">
                Locks in your #1 AI match:{" "}
                <strong className="text-white">{hairRecs[0].name}</strong>
                {beardRecs[0] ? (
                  <>
                    {" "}
                    + <strong className="text-white">{beardRecs[0].name}</strong>
                  </>
                ) : null}
                {" "}with coordinated mustache &amp; natural tone, ready to apply onto your face.
              </p>
            </div>
            <Link
              href={`/tryon/${sessionId}?mode=auto&styleId=${encodeURIComponent(hairRecs[0].styleId)}${
                beardRecs[0] ? `&beardId=${encodeURIComponent(beardRecs[0].styleId)}` : ""
              }`}
              data-testid="auto-apply-best-look"
              className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-[#D7BE96] px-4 py-2.5 text-xs font-semibold text-[#181917] transition hover:bg-[#E5CFA9]"
            >
              <Wand2 className="h-4 w-4" aria-hidden="true" />
              Auto-Apply Best Look on My Face
            </Link>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#262823] p-5">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#D7D2C7]">
                <Sliders className="h-3 w-3" aria-hidden="true" />
                Manual Custom Studio · Mix &amp; Test
              </span>
              <h2 className="font-display mt-2 text-2xl font-semibold text-white">
                Mix Haircut, Beard, Mustache &amp; Tone
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#C9C5BC]">
                Combine ANY hairstyle, beard style, dedicated mustache cut, and hair tone with a
                real-time Fit Score, live on-face preview, and Auto vs. Manual comparison.
              </p>
            </div>
            <Link
              href={`/tryon/${sessionId}?mode=manual&compare=1`}
              data-testid="open-manual-custom-studio"
              className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl border border-[#B69A70]/60 bg-[#1E1F1C] px-4 py-2.5 text-xs font-semibold text-[#F7F5F0] transition hover:bg-[#2F312B]"
            >
              <Sliders className="h-4 w-4 text-[#D7BE96]" aria-hidden="true" />
              Open Manual Custom Studio
            </Link>
          </div>
        </section>
      )}

      {/* Confirmed Profile Summary Banner */}
      {profileSummary && !loading && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E7E3DA] bg-white px-5 py-3.5 text-xs shadow-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold uppercase tracking-wide text-[#5F5E57]">
              Confirmed Inputs:
            </span>
            <span className="rounded-full bg-[#242521] px-3 py-1 font-semibold capitalize text-[#B69A70]">
              {profileSummary.faceShape} Face
              {typeof profileSummary.faceConfidencePct === "number"
                ? ` (${profileSummary.faceConfidencePct}% confidence${
                    profileSummary.secondaryFaceShape
                      ? ` · Secondary: ${profileSummary.secondaryFaceShape}${
                          typeof profileSummary.secondaryConfidencePct === "number"
                            ? ` ${profileSummary.secondaryConfidencePct}%`
                            : ""
                        }`
                      : ""
                  })`
                : ""}
            </span>
            <span className="rounded-full border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-1 capitalize text-[#20211F]">
              Texture: {profileSummary.hairTexture}
            </span>
            <span className="rounded-full border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-1 capitalize text-[#20211F]">
              Upkeep: {profileSummary.maintenanceLevel}
            </span>
            <span className="rounded-full border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-1 capitalize text-[#20211F]">
              Direction: {profileSummary.styleVibe}
            </span>
          </div>
          <Link
            href={`/analyze/${sessionId}`}
            className="font-semibold text-[#737A66] underline underline-offset-2 hover:text-[#20211F]"
          >
            Adjust traits
          </Link>
        </div>
      )}

      {loading ? (
        <div className="grid gap-5 md:grid-cols-2" aria-busy="true" aria-label="Loading recommendations">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-64 animate-pulse rounded-3xl border border-[#E7E3DA] bg-white"
            />
          ))}
        </div>
      ) : error ? (
        <div className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
          {error}
        </div>
      ) : (
        <>
          {faceCoach && (
            <section
              aria-label="How to Enhance Your Facial Features"
              className="space-y-4 rounded-3xl border border-[#B69A70]/45 bg-gradient-to-br from-[#242521] to-[#1A1B18] p-6 text-[#F7F5F0] shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#B69A70]">
                    Face Proportion &amp; Grooming Coach
                  </p>
                  <h2 className="font-display mt-0.5 text-2xl font-semibold text-white">
                    How to Enhance Your Facial Features
                  </h2>
                </div>
                <span className="rounded-full border border-[#B69A70]/40 bg-white/10 px-3 py-1 text-[11px] font-semibold capitalize text-[#F7F5F0]">
                  Profile: {faceCoach.faceShape}
                </span>
              </div>

              {faceCoach.proportionInsights.length > 0 && (
                <ul className="space-y-1 text-xs leading-relaxed text-[#F7F5F0]/85">
                  {faceCoach.proportionInsights.map((insight) => (
                    <li key={insight} className="flex items-start gap-2">
                      <span className="mt-0.5 font-bold text-[#B69A70]">•</span>
                      <span>{insight}</span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {faceCoach.actionableTips.map((tip) => (
                  <div
                    key={tip.area}
                    className="rounded-2xl border border-white/10 bg-white/5 p-3.5 text-xs"
                  >
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#B69A70]">
                      {tip.area}
                    </p>
                    <p className="mt-1 font-semibold text-white">{tip.title}</p>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#F7F5F0]/80">
                      {tip.guidance}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-[#B69A70]" aria-hidden="true" />
                <h2 className="font-display text-2xl font-semibold text-[#20211F]">
                  Top Hairstyle Matches
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {hairRecs.length >= 2 && (
                  <Link
                    href={`/tryon/${sessionId}?compare=1&lookA=${hairRecs[0].styleId}&lookB=${hairRecs[1].styleId}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#B69A70] bg-[#B69A70]/15 px-4 py-2 text-xs font-semibold text-[#20211F] hover:bg-[#B69A70]/25"
                  >
                    <Wand2 className="h-3.5 w-3.5 text-[#7A6136]" aria-hidden="true" />
                    Compare Look A vs Look B in Try-On
                  </Link>
                )}
                {compareIds.length === 2 && (
                  <button
                    type="button"
                    onClick={() => setShowCompare(true)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#242521] px-4 py-2 text-xs font-semibold text-[#F7F5F0] hover:bg-[#2F312B]"
                  >
                    <Scale className="h-3.5 w-3.5 text-[#B69A70]" aria-hidden="true" />
                    Compare Selected (2)
                  </button>
                )}
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              {hairRecs.map((item) => (
                <article
                  key={item.styleId}
                  className="flex flex-col overflow-hidden rounded-3xl border border-[#E7E3DA] bg-white shadow-xs"
                >
                  <div className="flex gap-4 p-5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.referenceImageUrl}
                      alt={item.name}
                      className="h-24 w-24 shrink-0 rounded-2xl bg-[#F7F5F0] object-cover ring-1 ring-[#E7E3DA]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-full bg-[#242521] px-3 py-0.5 text-[11px] font-semibold text-[#B69A70]">
                          #{item.rank} · {item.matchScore}% Match
                        </span>
                        <span className="text-[11px] font-medium capitalize text-[#5F5E57]">
                          {item.maintenanceLevel} upkeep
                        </span>
                      </div>
                      <h3 className="font-display mt-2 text-xl font-semibold text-[#20211F]">
                        {item.name}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#5F5E57]">
                        {item.explanation}
                      </p>
                      {item.limitationsNote && (
                        <p className="mt-1.5 text-[11px] font-medium text-[#8C6A2E]">
                          {item.limitationsNote}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Explicit Style Decision Predictions & Why This Suits You */}
                  {item.decisionSummary && (
                    <div className="mx-5 mb-4 space-y-2.5 rounded-2xl border border-[#E7E3DA] bg-[#FCFBF8] p-3.5 text-[11px]">
                      <div className="grid gap-2 sm:grid-cols-2">
                        <div className="rounded-xl bg-white p-2 ring-1 ring-[#E7E3DA]/70">
                          <span className="block text-[10px] font-semibold uppercase text-[#5F5E57]">
                            Hair Size &amp; Length
                          </span>
                          <span className="mt-0.5 block font-medium text-[#20211F]">
                            {item.decisionSummary.hairSizeAndLength.topLength}
                          </span>
                        </div>
                        <div className="rounded-xl bg-white p-2 ring-1 ring-[#E7E3DA]/70">
                          <span className="block text-[10px] font-semibold uppercase text-[#5F5E57]">
                            Shape &amp; Silhouette
                          </span>
                          <span className="mt-0.5 block font-medium text-[#20211F]">
                            {item.decisionSummary.hairShapeAndSilhouette}
                          </span>
                        </div>
                        <div className="rounded-xl bg-white p-2 ring-1 ring-[#E7E3DA]/70">
                          <span className="block text-[10px] font-semibold uppercase text-[#5F5E57]">
                            Beard &amp; Mustache Pairing
                          </span>
                          <span className="mt-0.5 block font-medium text-[#20211F]">
                            {item.decisionSummary.beardAndMustachePairing.beardStyle} ·{" "}
                            {item.decisionSummary.beardAndMustachePairing.mustacheShape}
                          </span>
                        </div>
                        <div className="rounded-xl bg-white p-2 ring-1 ring-[#E7E3DA]/70">
                          <span className="block text-[10px] font-semibold uppercase text-[#5F5E57]">
                            Recommended Hair Tone
                          </span>
                          <span className="mt-0.5 block font-medium text-[#20211F]">
                            {item.decisionSummary.hairColorTone.recommendedShade}
                          </span>
                        </div>
                      </div>

                      <div className="rounded-xl bg-white p-2.5 ring-1 ring-[#E7E3DA]/70">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[#737A66]">
                          Why This Suits You
                        </p>
                        <ul className="mt-1 space-y-1 text-[#20211F]">
                          {item.decisionSummary.whyThisSuitsYou.slice(0, 4).map((reason) => (
                            <li key={reason} className="flex items-start gap-1.5">
                              <span className="mt-0.5 font-bold text-[#737A66]">•</span>
                              <span>{reason}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}

                  {/* Transparent 5-Factor Breakdown */}
                  {item.scoreBreakdown && (
                    <div className="mx-5 mb-4 rounded-2xl border border-[#E7E3DA] bg-[#FCFBF8] p-3">
                      <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-[#5F5E57]">
                        Transparent Weighted Breakdown (100 pts)
                      </p>
                      <div className="grid grid-cols-5 gap-1.5 text-center text-[10px]">
                        {[
                          { label: "Shape", val: item.scoreBreakdown.faceShape, max: 30 },
                          { label: "Texture", val: item.scoreBreakdown.hairTexture, max: 25 },
                          { label: "Len/Dens", val: item.scoreBreakdown.lengthAndDensity, max: 20 },
                          { label: "Upkeep", val: item.scoreBreakdown.maintenance, max: 15 },
                          { label: "Vibe", val: item.scoreBreakdown.vibeAndPairing, max: 10 },
                        ].map((f) => (
                          <div key={f.label} className="rounded-lg bg-white px-1 py-1.5 ring-1 ring-[#E7E3DA]/70">
                            <span className="block text-[#5F5E57]">{f.label}</span>
                            <span className="font-semibold text-[#20211F]">
                              {f.val}/{f.max}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="mt-auto flex flex-wrap gap-2 border-t border-[#E7E3DA] bg-[#FCFBF8] px-5 py-3.5">
                    <button
                      type="button"
                      onClick={() =>
                        setActiveCard({
                          name: item.name,
                          category: item.category,
                          referenceImageUrl: item.referenceImageUrl,
                          maintenanceLevel: item.maintenanceLevel,
                          barberSpec: item.barberCard,
                          hairColorTone: item.decisionSummary?.hairColorTone.recommendedShade,
                          barberBlueprint: item.barberBlueprint,
                          confirmedFaceShape: profileSummary?.faceShape,
                          hairCharacteristics: traitLine,
                          sessionId,
                          hairstyleId: item.styleId,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#242521] px-4 py-1.5 text-xs font-semibold text-[#F7F5F0] hover:bg-[#2F312B]"
                    >
                      <ClipboardList className="h-3.5 w-3.5 text-[#B69A70]" aria-hidden="true" />
                      Barber Card
                    </button>
                    <Link
                      href={`/tryon/${sessionId}?styleId=${item.styleId}&type=hairstyle`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#737A66]/40 bg-[#737A66]/10 px-4 py-1.5 text-xs font-semibold text-[#20211F] hover:bg-[#737A66]/20"
                    >
                      <Wand2 className="h-3.5 w-3.5 text-[#737A66]" aria-hidden="true" />
                      Try-On Studio
                    </Link>
                    <Link
                      href={`/salons?category=${item.category === "women_hair" ? "womens" : "mens"}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#B69A70]/50 bg-[#B69A70]/10 px-3.5 py-1.5 text-xs font-semibold text-[#20211F] hover:bg-[#B69A70]/20"
                    >
                      Book at a Pakistan Salon →
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleCompare(item.styleId)}
                      className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                        compareIds.includes(item.styleId)
                          ? "border-[#242521] bg-[#242521] text-[#F7F5F0]"
                          : "border-[#E7E3DA] bg-white text-[#20211F] hover:bg-[#F7F5F0]"
                      }`}
                    >
                      <Scale className="h-3.5 w-3.5" aria-hidden="true" />
                      {compareIds.includes(item.styleId) ? "Comparing" : "Compare"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSave(item.styleId)}
                      className="ml-auto inline-flex items-center gap-1 rounded-full border border-[#E7E3DA] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#20211F] hover:bg-[#F7F5F0]"
                    >
                      {savedIds.has(item.styleId) ? (
                        <>
                          <BookmarkCheck className="h-3.5 w-3.5 text-[#737A66]" aria-hidden="true" />
                          Saved
                        </>
                      ) : (
                        <>
                          <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                          Save
                        </>
                      )}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {beardRecs.length > 0 && (
            <section className="space-y-4">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#20211F]">
                  Coordinated Beard Recommendations
                </h2>
                <p className="mt-0.5 text-xs text-[#5F5E57]">
                  Optional facial hair pairings balanced with your face proportions and top hairstyle
                  match (even if currently clean-shaven).
                </p>
              </div>
              <div className="grid gap-4 md:grid-cols-3">
                {beardRecs.map((b) => (
                  <article
                    key={b.styleId}
                    className="flex flex-col rounded-2xl border border-[#E7E3DA] bg-white p-5 shadow-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-full bg-[#F7F5F0] px-3 py-0.5 text-[11px] font-semibold text-[#20211F]">
                        {b.matchScore}% Match
                      </span>
                      {b.compatibleWithSelectedHairstyle && (
                        <span className="rounded-full bg-[#737A66]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#737A66]">
                          Top Hair Pairing
                        </span>
                      )}
                    </div>
                    <h3 className="font-display mt-2.5 text-lg font-semibold text-[#20211F]">
                      {b.name}
                    </h3>
                    <p className="mt-1 flex-1 text-xs leading-relaxed text-[#5F5E57]">
                      {b.explanation}
                    </p>
                    <div className="mt-4 flex gap-2 border-t border-[#E7E3DA] pt-3">
                      <button
                        type="button"
                        onClick={() =>
                          setActiveCard({
                            name: b.name,
                            category: "beard",
                            referenceImageUrl: b.referenceImageUrl,
                            maintenanceLevel: b.maintenanceLevel,
                            barberSpec: b.barberCard,
                            hairColorTone: b.decisionSummary?.hairColorTone.recommendedShade,
                            barberBlueprint: b.barberBlueprint,
                            confirmedFaceShape: profileSummary?.faceShape,
                            hairCharacteristics: traitLine,
                            sessionId,
                            beardStyleId: b.styleId,
                          })
                        }
                        className="flex-1 rounded-full bg-[#242521] px-3 py-1.5 text-xs font-semibold text-[#F7F5F0] hover:bg-[#2F312B]"
                      >
                        Barber Card
                      </button>
                      <Link
                        href={`/tryon/${sessionId}?styleId=${b.styleId}&type=beard`}
                        className="rounded-full border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-1.5 text-xs font-semibold text-[#20211F] hover:border-[#B69A70]"
                      >
                        Preview
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {matchedCelebrities.length > 0 && (
            <section className="space-y-4 rounded-3xl border border-[#E7E3DA] bg-[#1E1F1C] p-6 text-[#F7F5F0] shadow-xs">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D7BE96]">
                    <Star className="h-3.5 w-3.5" aria-hidden="true" />
                    Celebrity Lookbook Match
                  </p>
                  <h2 className="font-display mt-1 text-2xl font-semibold text-white">
                    Celebrities With Your{" "}
                    <span className="capitalize">{profileSummary?.faceShape}</span> Face Shape
                  </h2>
                  <p className="mt-0.5 text-xs text-[#C9C5BC]">
                    Preview any celebrity&apos;s exact haircut &amp; beard on your own face with
                    multi-reference AI Virtual Try-On.
                  </p>
                </div>
                <Link
                  href="/celebrities"
                  className="rounded-full border border-[#B69A70]/50 px-4 py-1.5 text-xs font-semibold text-[#E5CFA9] transition hover:bg-[#B69A70]/15"
                >
                  Explore All 20 Looks →
                </Link>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                {matchedCelebrities.map((celeb) => (
                  <div
                    key={celeb.slug}
                    className="flex flex-col overflow-hidden rounded-2xl border border-[#353730] bg-[#262823]"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#181917]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={celeb.imageUrl}
                        alt={`${celeb.name} — ${celeb.hairStyleName}`}
                        className="h-full w-full object-cover object-top"
                      />
                      {celeb.matchScore !== null && (
                        <span className="absolute left-2.5 top-2.5 rounded-full bg-[#1E1F1C]/90 px-2 py-0.5 text-[10px] font-semibold text-[#E5CFA9] ring-1 ring-[#B69A70]/50">
                          {celeb.matchScore}% Match
                        </span>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-3.5">
                      <h3 className="font-display text-base font-semibold text-white">
                        {celeb.name}
                      </h3>
                      <p className="mt-0.5 line-clamp-1 text-xs text-[#C9C5BC]">
                        {celeb.hairStyleName}
                      </p>
                      <Link
                        href={`/tryon/${sessionId}?celebrity=${encodeURIComponent(celeb.slug)}`}
                        className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#B69A70] px-3 py-2 text-xs font-semibold text-[#1E1F1C] transition hover:bg-[#C8AE86]"
                      >
                        <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Try On Me
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <FeedbackWidget sessionId={sessionId} targetType="recommendation" />
        </>
      )}

      <BarberCardModal style={activeCard} onClose={() => setActiveCard(null)} />

      {showCompare && comparedItems.length === 2 && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Side-by-Side Style Comparison"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#242521]/70 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-[#E7E3DA] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E7E3DA] pb-3.5">
              <h2 className="font-display text-2xl font-semibold text-[#20211F]">
                Side-by-Side Style Comparison
              </h2>
              <button
                type="button"
                onClick={() => setShowCompare(false)}
                className="rounded-full p-1.5 text-[#5F5E57] hover:bg-[#F7F5F0] hover:text-[#20211F]"
                aria-label="Close comparison"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {comparedItems.map((item) => (
                <div
                  key={item.styleId}
                  className="rounded-2xl border border-[#E7E3DA] bg-[#FCFBF8] p-4 text-xs"
                >
                  <p className="font-semibold text-[#737A66]">{item.matchScore}% Weighted Match</p>
                  <h3 className="font-display mt-1 text-lg font-semibold text-[#20211F]">
                    {item.name}
                  </h3>
                  <p className="mt-1.5 leading-relaxed text-[#5F5E57]">{item.explanation}</p>
                  <dl className="mt-3 space-y-2 border-t border-[#E7E3DA] pt-3">
                    <div>
                      <dt className="font-semibold text-[#20211F]">Maintenance</dt>
                      <dd className="capitalize text-[#5F5E57]">{item.maintenanceLevel}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-[#20211F]">Top Spec</dt>
                      <dd className="text-[#5F5E57]">
                        {item.barberCard.topStyle} ({item.barberCard.topLength})
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-[#20211F]">Sides &amp; Fade</dt>
                      <dd className="text-[#5F5E57]">
                        {item.barberCard.sideStyle} · {item.barberCard.fadeType}
                      </dd>
                    </div>
                    {item.limitationsNote && (
                      <div>
                        <dt className="font-semibold text-[#8C6A2E]">Trade-offs</dt>
                        <dd className="text-[#8C6A2E]">{item.limitationsNote}</dd>
                      </div>
                    )}
                  </dl>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
