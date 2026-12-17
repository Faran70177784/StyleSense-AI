"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  Camera,
  ClipboardList,
  History,
  Scissors,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { formatDate } from "@/lib/utils";

interface HistorySession {
  id: string;
  sourceImageUrl: string | null;
  status: string;
  confirmedFaceShape: string | null;
  topStyleName: string | null;
  createdAt: string;
}

interface SavedBarberCard {
  _id: string;
  hairstyleName: string;
  beardStyleName?: string;
  faceShapeEstimate?: string;
  topLength: string;
  sideStyle: string;
  createdAt: string;
}

interface DashboardData {
  profile: {
    name: string;
    dailyQuota: {
      analysisUsed: number;
      analysisLimit: number;
      colorPreviewUsed: number;
      colorPreviewLimit: number;
      tryOnUsed: number;
      tryOnLimit: number;
    };
    preferences: {
      groomingCategory: string;
      maintenanceLevel: string;
      styleVibe: string;
    };
  } | null;
  stats: {
    totalAnalyses: number;
    savedStylesCount: number;
    favouriteTryOnsCount: number;
    mostFrequentFaceShape: string | null;
  };
  sessions: HistorySession[];
  barberCards: SavedBarberCard[];
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [profileRes, historyRes, cardsRes] = await Promise.all([
          fetch("/api/profile"),
          fetch("/api/history?page=1&limit=5"),
          fetch("/api/barber-cards"),
        ]);

        if (!profileRes.ok || !historyRes.ok) {
          throw new Error("Could not load dashboard data.");
        }

        const [profileJson, historyJson, cardsJson] = await Promise.all([
          profileRes.json(),
          historyRes.json(),
          cardsRes.ok ? cardsRes.json() : Promise.resolve({ cards: [] }),
        ]);

        if (active) {
          setData({
            profile: profileJson.profile,
            stats: historyJson.stats,
            sessions: historyJson.sessions,
            barberCards: Array.isArray(cardsJson.cards) ? cardsJson.cards.slice(0, 3) : [],
          });
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Unable to load dashboard.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading personal grooming studio">
        <div className="h-36 animate-pulse rounded-3xl border border-[#E7E3DA] bg-[#242521]/90" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-28 animate-pulse rounded-2xl border border-[#E7E3DA] bg-white"
            />
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-20 animate-pulse rounded-2xl border border-[#E7E3DA] bg-white"
            />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="h-64 animate-pulse rounded-2xl border border-[#E7E3DA] bg-white lg:col-span-2" />
          <div className="h-64 animate-pulse rounded-2xl border border-[#E7E3DA] bg-white" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        <div className="flex items-center gap-2 font-semibold">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          Dashboard Unavailable
        </div>
        <p className="mt-1 text-xs">{error || "Please try refreshing the page."}</p>
      </div>
    );
  }

  const quota = data.profile?.dailyQuota;

  return (
    <div className="space-y-6">
      {/* Header Studio Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-[#242521] bg-[#242521] p-6 text-[#F7F5F0] shadow-sm sm:p-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#B69A70]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Personal Grooming Studio
            </p>
            <h1 className="font-display mt-1.5 text-3xl font-semibold tracking-tight text-white">
              Welcome back, {data.profile?.name || "Stylist"}
            </h1>
            {quota && (
              <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-[#F7F5F0]/80">
                <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1">
                  Analyses today:{" "}
                  <strong className="text-white">
                    {quota.analysisUsed}/{quota.analysisLimit}
                  </strong>
                </span>
                <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1">
                  Colour preview saves:{" "}
                  <strong className="text-white">
                    {quota.colorPreviewUsed ?? 0}/{quota.colorPreviewLimit ?? 15}
                  </strong>
                </span>
                <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1">
                  Experimental AI try-ons:{" "}
                  <strong className="text-white">
                    {quota.tryOnUsed}/{quota.tryOnLimit}
                  </strong>
                </span>
              </div>
            )}
          </div>
          <Link
            href="/analyze"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#B69A70] px-6 py-3 text-sm font-semibold text-[#20211F] transition-colors hover:bg-[#C6AD87]"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            Start New Analysis
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          {
            label: "Total Analyses",
            value: String(data.stats.totalAnalyses),
            icon: Camera,
            sub: "Completed sessions",
          },
          {
            label: "Saved Styles",
            value: String(data.stats.savedStylesCount),
            icon: Bookmark,
            sub: "Hairstyles & beards",
          },
          {
            label: "Saved Previews",
            value: String(data.stats.favouriteTryOnsCount),
            icon: Sparkles,
            sub: "Hair colour & try-ons",
          },
          {
            label: "Latest Profile Shape",
            value: data.stats.mostFrequentFaceShape
              ? data.stats.mostFrequentFaceShape.toUpperCase()
              : "—",
            icon: Scissors,
            sub: "Most frequent shape",
          },
        ].map(({ label, value, icon: Icon, sub }) => (
          <div
            key={label}
            className="rounded-2xl border border-[#E7E3DA] bg-white p-5 shadow-xs"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#77766F]">{label}</p>
              <Icon className="h-4 w-4 text-[#737A66]" aria-hidden="true" />
            </div>
            <p className="font-display mt-2 text-3xl font-semibold text-[#20211F]">{value}</p>
            <p className="mt-1 text-[11px] text-[#77766F]">{sub}</p>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          href="/catalogue/hairstyles"
          className="group flex items-center justify-between rounded-2xl border border-[#E7E3DA] bg-white p-4 transition-colors hover:border-[#B69A70]"
        >
          <div>
            <p className="text-sm font-semibold text-[#20211F]">Hairstyle Catalogue</p>
            <p className="text-xs text-[#77766F]">Explore men&apos;s &amp; women&apos;s cuts</p>
          </div>
          <ArrowRight className="h-4 w-4 text-[#77766F] transition-transform group-hover:translate-x-0.5 group-hover:text-[#20211F]" />
        </Link>
        <Link
          href="/catalogue/beards"
          className="group flex items-center justify-between rounded-2xl border border-[#E7E3DA] bg-white p-4 transition-colors hover:border-[#B69A70]"
        >
          <div>
            <p className="text-sm font-semibold text-[#20211F]">Beard Catalogue</p>
            <p className="text-xs text-[#77766F]">Compare stubble, boxed &amp; full beards</p>
          </div>
          <ArrowRight className="h-4 w-4 text-[#77766F] transition-transform group-hover:translate-x-0.5 group-hover:text-[#20211F]" />
        </Link>
        <Link
          href="/settings"
          className="group flex items-center justify-between rounded-2xl border border-[#E7E3DA] bg-white p-4 transition-colors hover:border-[#B69A70]"
        >
          <div>
            <p className="text-sm font-semibold text-[#20211F]">Styling Preferences</p>
            <p className="text-xs capitalize text-[#77766F]">
              {data.profile?.preferences.maintenanceLevel || "medium"} upkeep ·{" "}
              {data.profile?.preferences.styleVibe || "modern"}
            </p>
          </div>
          <ArrowRight className="h-4 w-4 text-[#77766F] transition-transform group-hover:translate-x-0.5 group-hover:text-[#20211F]" />
        </Link>
        <Link
          href="/settings#privacy-controls"
          className="group flex items-center justify-between rounded-2xl border border-[#E7E3DA] bg-white p-4 transition-colors hover:border-[#B69A70]"
        >
          <div>
            <p className="flex items-center gap-1.5 text-sm font-semibold text-[#20211F]">
              <ShieldCheck className="h-4 w-4 text-[#737A66]" aria-hidden="true" />
              Consent &amp; Privacy
            </p>
            <p className="text-xs text-[#77766F]">Review permissions or purge photos</p>
          </div>
          <ArrowRight className="h-4 w-4 text-[#77766F] transition-transform group-hover:translate-x-0.5 group-hover:text-[#20211F]" />
        </Link>
      </div>

      {/* Main Content Split: Recent Analyses + Recent Barber Cards */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-[#E7E3DA] bg-white p-5 shadow-xs lg:col-span-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-[#737A66]" aria-hidden="true" />
              <h2 className="text-base font-semibold text-[#20211F]">Recent Analyses</h2>
            </div>
            <Link
              href="/history"
              className="text-xs font-semibold text-[#737A66] underline-offset-4 hover:underline"
            >
              View All
            </Link>
          </div>

          {data.sessions.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-[#E7E3DA] bg-[#F7F5F0]/60 p-8 text-center">
              <Camera className="mx-auto h-8 w-8 text-[#77766F]" aria-hidden="true" />
              <p className="mt-2 text-sm font-semibold text-[#20211F]">No analyses yet</p>
              <p className="mt-1 text-xs text-[#77766F]">
                Upload a front-facing photo to start your guided face-shape, hair, and beard workflow.
              </p>
              <Link
                href="/analyze"
                className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#242521] px-5 py-2.5 text-xs font-semibold text-[#F7F5F0] hover:bg-[#2F312B]"
              >
                Upload Your First Photo
              </Link>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-[#E7E3DA]/60">
              {data.sessions.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 py-3.5">
                  <div className="flex items-center gap-3.5">
                    {s.sourceImageUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={s.sourceImageUrl}
                        alt="Uploaded analysis photo"
                        className="h-12 w-12 rounded-xl object-cover ring-1 ring-[#E7E3DA]"
                      />
                    ) : (
                      <div
                        title="Ephemeral session (photo not stored)"
                        className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F7F5F0] text-[#77766F] ring-1 ring-[#E7E3DA]"
                      >
                        <Camera className="h-5 w-5" aria-hidden="true" />
                      </div>
                    )}
                    <div>
                      <p className="text-sm font-semibold text-[#20211F]">
                        {s.topStyleName || "Uploaded Photo Session"}
                      </p>
                      <p className="text-xs text-[#77766F]">
                        {formatDate(s.createdAt)} ·{" "}
                        <span className="capitalize">{s.status.replace("_", " ")}</span>
                        {s.confirmedFaceShape ? ` · Shape: ${s.confirmedFaceShape}` : ""}
                      </p>
                    </div>
                  </div>
                  <Link
                    href={`/analyze/${s.id}/recommendations`}
                    className="rounded-full border border-[#E7E3DA] bg-[#FCFBF8] px-3.5 py-1.5 text-xs font-semibold text-[#20211F] transition-colors hover:border-[#B69A70] hover:bg-[#F7F5F0]"
                  >
                    Open
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Saved Barber Reference Cards */}
        <div className="rounded-2xl border border-[#E7E3DA] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-[#737A66]" aria-hidden="true" />
              <h2 className="text-base font-semibold text-[#20211F]">Barber Cards</h2>
            </div>
            <Link
              href="/saved"
              className="text-xs font-semibold text-[#737A66] underline-offset-4 hover:underline"
            >
              Saved Styles
            </Link>
          </div>

          {data.barberCards.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-[#E7E3DA] bg-[#F7F5F0]/60 p-6 text-center">
              <ClipboardList className="mx-auto h-7 w-7 text-[#77766F]" aria-hidden="true" />
              <p className="mt-2 text-xs font-semibold text-[#20211F]">
                No saved Barber Cards yet
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-[#77766F]">
                Open any cut in Recommendations or the Catalogue and click &ldquo;Save Barber Card&rdquo; for chair-ready reference specs.
              </p>
            </div>
          ) : (
            <ul className="mt-4 space-y-3">
              {data.barberCards.map((card) => (
                <li
                  key={card._id}
                  className="rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[#20211F]">{card.hairstyleName}</p>
                    {card.faceShapeEstimate && (
                      <span className="rounded-full bg-[#F7F5F0] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#737A66]">
                        {card.faceShapeEstimate}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[#77766F]">
                    Top: {card.topLength} · Sides: {card.sideStyle}
                  </p>
                  <p className="mt-1 text-[11px] text-[#77766F]">
                    Saved {formatDate(card.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
