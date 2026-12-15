"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Sparkles,
  ClipboardList,
  Bookmark,
  BookmarkCheck,
  Wand2,
  ArrowLeft,
  Loader2,
  AlertCircle,
  Scale,
  X,
} from "lucide-react";
import { BarberCardModal, type BarberCardStyle } from "@/components/ui/BarberCardModal";
import { FeedbackWidget } from "@/components/ui/FeedbackWidget";
import type { IBarberSpec } from "@/models/Style";

interface RecItem {
  rank: number;
  styleId: string;
  slug: string;
  name: string;
  category: string;
  referenceImageUrl: string;
  maintenanceLevel: string;
  matchScore: number;
  explanation: string;
  limitationsNote?: string | null;
  compatibleWithSelectedHairstyle?: boolean;
  barberCard: IBarberSpec;
}

export default function RecommendationsPage() {
  const params = useParams<{ id: string }>();
  const sessionId = params.id;

  const [category, setCategory] = useState<"men_hair" | "women_hair">("men_hair");
  const [hairRecs, setHairRecs] = useState<RecItem[]>([]);
  const [beardRecs, setBeardRecs] = useState<RecItem[]>([]);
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
      setExplanationSource(hairData.explanationSource || "deterministic_fallback");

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

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <Link
            href={`/analyze/${sessionId}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Face &amp; Hair Profile
          </Link>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Personalized Style Recommendations
          </h1>
          {explanationSource && (
            <p className="mt-0.5 text-xs text-slate-500">
              Explanation engine:{" "}
              <span className="font-semibold text-teal-700">
                {explanationSource === "llm_grounded"
                  ? "Grounded Gemini AI Explanations"
                  : "Deterministic Multi-Factor Reasoning (Fallback Mode)"}
              </span>
            </p>
          )}
        </div>

        <div className="flex gap-1.5 rounded-xl border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setCategory("men_hair")}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
              category === "men_hair"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            Men&apos;s Hair &amp; Beard
          </button>
          <button
            type="button"
            onClick={() => setCategory("women_hair")}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
              category === "women_hair"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            Women&apos;s Hairstyles
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex min-h-[40vh] items-center justify-center gap-2 text-sm text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-teal-600" />
          Ranking compatible styles &amp; generating explanations...
        </div>
      ) : error ? (
        <div className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          <AlertCircle className="h-5 w-5 shrink-0" />
          {error}
        </div>
      ) : (
        <>
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-teal-700" />
                <h2 className="text-lg font-bold text-slate-900">Top Hairstyle Matches</h2>
              </div>
              {compareIds.length === 2 && (
                <button
                  type="button"
                  onClick={() => setShowCompare(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
                >
                  <Scale className="h-3.5 w-3.5" />
                  Compare Selected (2)
                </button>
              )}
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              {hairRecs.map((item) => (
                <article
                  key={item.styleId}
                  className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
                >
                  <div className="flex gap-4 p-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.referenceImageUrl}
                      alt={item.name}
                      className="h-24 w-24 shrink-0 rounded-xl object-cover ring-1 ring-slate-200"
                    />
                    <div className="flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-teal-800">
                          #{item.rank} · {item.matchScore}% Match
                        </span>
                        <span className="text-[11px] font-medium capitalize text-slate-500">
                          {item.maintenanceLevel} upkeep
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-base font-bold text-slate-900">{item.name}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {item.explanation}
                      </p>
                      {item.limitationsNote && (
                        <p className="mt-1.5 text-[11px] text-amber-700">{item.limitationsNote}</p>
                      )}
                    </div>
                  </div>

                  <div className="mt-auto flex flex-wrap gap-2 border-t border-slate-100 bg-slate-50/70 px-4 py-3">
                    <button
                      type="button"
                      onClick={() =>
                        setActiveCard({
                          name: item.name,
                          category: item.category,
                          referenceImageUrl: item.referenceImageUrl,
                          maintenanceLevel: item.maintenanceLevel,
                          barberSpec: item.barberCard,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      <ClipboardList className="h-3.5 w-3.5 text-teal-400" />
                      Barber Card
                    </button>
                    <Link
                      href={`/tryon/${sessionId}?styleId=${item.styleId}&type=hairstyle`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-teal-600 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-900 hover:bg-teal-100"
                    >
                      <Wand2 className="h-3.5 w-3.5" />
                      Virtual Try-On
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleCompare(item.styleId)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                        compareIds.includes(item.styleId)
                          ? "border-teal-700 bg-teal-50 text-teal-900"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <Scale className="h-3.5 w-3.5" />
                      {compareIds.includes(item.styleId) ? "Comparing" : "Compare"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSave(item.styleId)}
                      className="ml-auto inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      {savedIds.has(item.styleId) ? (
                        <>
                          <BookmarkCheck className="h-3.5 w-3.5 text-teal-600" />
                          Saved
                        </>
                      ) : (
                        <>
                          <Bookmark className="h-3.5 w-3.5" />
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
              <h2 className="text-lg font-bold text-slate-900">
                Coordinated Beard Recommendations
              </h2>
              <div className="grid gap-4 md:grid-cols-3">
                {beardRecs.map((b) => (
                  <article
                    key={b.styleId}
                    className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-800">
                        {b.matchScore}% Match
                      </span>
                      {b.compatibleWithSelectedHairstyle && (
                        <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-800">
                          Top Hair Pairing
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 text-sm font-bold text-slate-900">{b.name}</h3>
                    <p className="mt-1 flex-1 text-xs leading-relaxed text-slate-600">
                      {b.explanation}
                    </p>
                    <div className="mt-3 flex gap-2 border-t border-slate-100 pt-3">
                      <button
                        type="button"
                        onClick={() =>
                          setActiveCard({
                            name: b.name,
                            category: "beard",
                            referenceImageUrl: b.referenceImageUrl,
                            maintenanceLevel: b.maintenanceLevel,
                            barberSpec: b.barberCard,
                          })
                        }
                        className="flex-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        Barber Card
                      </button>
                      <Link
                        href={`/tryon/${sessionId}?styleId=${b.styleId}&type=beard`}
                        className="rounded-lg border border-teal-600 bg-teal-50 px-2.5 py-1.5 text-xs font-semibold text-teal-900 hover:bg-teal-100"
                      >
                        Try On
                      </Link>
                    </div>
                  </article>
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
        >
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-base font-bold text-slate-900">Side-by-Side Style Comparison</h2>
              <button
                type="button"
                onClick={() => setShowCompare(false)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
                aria-label="Close comparison"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {comparedItems.map((item) => (
                <div key={item.styleId} className="rounded-xl border border-slate-200 p-4 text-xs">
                  <p className="font-bold text-teal-800">{item.matchScore}% Weighted Match</p>
                  <h3 className="mt-1 text-sm font-bold text-slate-900">{item.name}</h3>
                  <p className="mt-1.5 text-slate-600">{item.explanation}</p>
                  <dl className="mt-3 space-y-1.5 border-t border-slate-100 pt-3">
                    <div>
                      <dt className="font-semibold text-slate-800">Maintenance</dt>
                      <dd className="capitalize text-slate-600">{item.maintenanceLevel}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-slate-800">Top Spec</dt>
                      <dd className="text-slate-600">
                        {item.barberCard.topStyle} ({item.barberCard.topLength})
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-slate-800">Sides &amp; Fade</dt>
                      <dd className="text-slate-600">
                        {item.barberCard.sideStyle} · {item.barberCard.fadeType}
                      </dd>
                    </div>
                    {item.limitationsNote && (
                      <div>
                        <dt className="font-semibold text-amber-800">Trade-offs</dt>
                        <dd className="text-amber-700">{item.limitationsNote}</dd>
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
