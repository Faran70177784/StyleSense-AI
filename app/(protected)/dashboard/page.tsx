"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  CalendarCheck2,
  Camera,
  ClipboardList,
  Edit2,
  Eye,
  History,
  MessageSquareText,
  Scissors,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { AnalyticsCharts, type DashboardStatsPayload } from "@/components/dashboard/AnalyticsCharts";
import {
  LookbookComparisonModal,
  type LookbookPreviewItem,
} from "@/components/tryon/LookbookComparisonModal";
import type { RoutineView } from "@/lib/routine-service";
import { BarberCardModal, type BarberCardStyle } from "@/components/ui/BarberCardModal";
import { EditBarberCardModal, type EditableBarberCard } from "@/components/ui/EditBarberCardModal";
import { formatDate } from "@/lib/utils";

interface HistorySession {
  id: string;
  sourceImageUrl: string | null;
  status: string;
  confirmedFaceShape: string | null;
  topStyleName: string | null;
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
  analytics: DashboardStatsPayload | null;
  sessions: HistorySession[];
  barberCards: EditableBarberCard[];
  lookbook: LookbookPreviewItem[];
  routine: RoutineView | null;
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [viewingCard, setViewingCard] = useState<BarberCardStyle | null>(null);
  const [editingCard, setEditingCard] = useState<EditableBarberCard | null>(null);
  const [viewingLookbook, setViewingLookbook] = useState<LookbookPreviewItem | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [profileRes, historyRes, cardsRes, statsRes, lookbookRes, routineRes] = await Promise.all([
          fetch("/api/profile"),
          fetch("/api/history?page=1&limit=5"),
          fetch("/api/barber-cards"),
          fetch("/api/stats"),
          fetch("/api/tryon/lookbook"),
          fetch("/api/routine"),
        ]);

        if (!profileRes.ok || !historyRes.ok) {
          throw new Error("Could not load dashboard data.");
        }

        const [profileJson, historyJson, cardsJson, statsJson, lookbookJson, routineJson] = await Promise.all([
          profileRes.json(),
          historyRes.json(),
          cardsRes.ok ? cardsRes.json() : Promise.resolve({ cards: [] }),
          statsRes.ok ? statsRes.json() : Promise.resolve(null),
          lookbookRes.ok ? lookbookRes.json() : Promise.resolve({ items: [] }),
          routineRes.ok ? routineRes.json() : Promise.resolve({ routine: null }),
        ]);

        if (active) {
          setData({
            profile: profileJson.profile,
            stats: historyJson.stats,
            analytics: statsJson,
            sessions: historyJson.sessions,
            barberCards: Array.isArray(cardsJson.cards) ? cardsJson.cards.slice(0, 4) : [],
            lookbook: Array.isArray(lookbookJson.items) ? lookbookJson.items.slice(0, 4) : [],
            routine: routineJson.routine ?? null,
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
        <div className="grid gap-5 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-44 animate-pulse rounded-2xl border border-[#E7E3DA] bg-white"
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
            label: "Top Face Profile",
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
              <p className="text-xs font-medium text-[#5F5E57]">{label}</p>
              <Icon className="h-4 w-4 text-[#737A66]" aria-hidden="true" />
            </div>
            <p className="font-display mt-2 text-3xl font-semibold text-[#20211F]">{value}</p>
            <p className="mt-1 text-[11px] text-[#5F5E57]">{sub}</p>
          </div>
        ))}
      </div>

      {/* Interactive SVG Analytics Charts */}
      <AnalyticsCharts stats={data.analytics} />

      {/* Daily Grooming Routine & Next Trim Countdown Widget */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="flex items-center justify-between gap-4 rounded-2xl border border-[#E7E3DA] bg-white p-5 shadow-xs">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#565C4B]">
              <Scissors className="h-3.5 w-3.5" aria-hidden="true" />
              Next Trim Countdown
            </p>
            <p className="font-display text-2xl font-semibold text-[#20211F]">
              {data.routine?.trim?.nextTrimDate
                ? data.routine.trim.daysUntilNextTrim !== null &&
                  data.routine.trim.daysUntilNextTrim >= 0
                  ? `${data.routine.trim.daysUntilNextTrim} day${
                      data.routine.trim.daysUntilNextTrim === 1 ? "" : "s"
                    } until trim`
                  : `${Math.abs(data.routine.trim.daysUntilNextTrim ?? 0)} day(s) overdue`
                : "Set your trim cadence"}
            </p>
            <p className="text-xs text-[#5F5E57]">
              {data.routine?.trim?.nextTrimDate
                ? `Target date: ${formatDate(data.routine.trim.nextTrimDate)} · Every ${
                    data.routine.trim.trimIntervalWeeks
                  } wks`
                : "Log your last haircut to get automatic trim reminders."}
            </p>
          </div>
          <Link
            href="/routine"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#242521] px-4 py-2 text-xs font-semibold text-[#F7F5F0] hover:bg-[#2F312B]"
          >
            <CalendarCheck2 className="h-3.5 w-3.5 text-[#B69A70]" aria-hidden="true" />
            Manage Routine
          </Link>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-2xl border border-[#E7E3DA] bg-white p-5 shadow-xs">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#565C4B]">
              <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
              Grounded AI Stylist
            </p>
            <p className="font-display text-2xl font-semibold text-[#20211F]">
              Personal Consultation
            </p>
            <p className="text-xs text-[#5F5E57]">
              Morning steps done today:{" "}
              <strong className="text-[#20211F]">
                {(data.routine?.steps ?? []).filter((s) => s.completedToday).length}/
                {(data.routine?.steps ?? []).length}
              </strong>{" "}
              · Ask for barber scripts or humidity prep.
            </p>
          </div>
          <Link
            href="/assistant"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#B69A70] bg-[#B69A70]/15 px-4 py-2 text-xs font-semibold text-[#20211F] hover:bg-[#B69A70]/25"
          >
            Open Stylist
          </Link>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          href="/catalogue/hairstyles"
          className="group flex items-center justify-between rounded-2xl border border-[#E7E3DA] bg-white p-4 transition-colors hover:border-[#B69A70]"
        >
          <div>
            <p className="text-sm font-semibold text-[#20211F]">Hairstyle Catalogue</p>
            <p className="text-xs text-[#5F5E57]">Explore men&apos;s &amp; women&apos;s cuts</p>
          </div>
          <ArrowRight className="h-4 w-4 text-[#5F5E57] transition-transform group-hover:translate-x-0.5 group-hover:text-[#20211F]" />
        </Link>
        <Link
          href="/catalogue/beards"
          className="group flex items-center justify-between rounded-2xl border border-[#E7E3DA] bg-white p-4 transition-colors hover:border-[#B69A70]"
        >
          <div>
            <p className="text-sm font-semibold text-[#20211F]">Beard Catalogue</p>
            <p className="text-xs text-[#5F5E57]">Compare stubble, boxed &amp; full beards</p>
          </div>
          <ArrowRight className="h-4 w-4 text-[#5F5E57] transition-transform group-hover:translate-x-0.5 group-hover:text-[#20211F]" />
        </Link>
        <Link
          href="/settings"
          className="group flex items-center justify-between rounded-2xl border border-[#E7E3DA] bg-white p-4 transition-colors hover:border-[#B69A70]"
        >
          <div>
            <p className="text-sm font-semibold text-[#20211F]">Styling Preferences</p>
            <p className="text-xs capitalize text-[#5F5E57]">
              {data.profile?.preferences.maintenanceLevel || "medium"} upkeep ·{" "}
              {data.profile?.preferences.styleVibe || "modern"}
            </p>
          </div>
          <ArrowRight className="h-4 w-4 text-[#5F5E57] transition-transform group-hover:translate-x-0.5 group-hover:text-[#20211F]" />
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
            <p className="text-xs text-[#5F5E57]">Review permissions or purge photos</p>
          </div>
          <ArrowRight className="h-4 w-4 text-[#5F5E57] transition-transform group-hover:translate-x-0.5 group-hover:text-[#20211F]" />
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
              <Camera className="mx-auto h-8 w-8 text-[#5F5E57]" aria-hidden="true" />
              <p className="mt-2 text-sm font-semibold text-[#20211F]">No analyses yet</p>
              <p className="mt-1 text-xs text-[#5F5E57]">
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
                        className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F7F5F0] text-[#5F5E57] ring-1 ring-[#E7E3DA]"
                      >
                        <Camera className="h-5 w-5" aria-hidden="true" />
                      </div>
                    )}
                    <div>
                      <p className="text-sm font-semibold text-[#20211F]">
                        {s.topStyleName || "Uploaded Photo Session"}
                      </p>
                      <p className="text-xs text-[#5F5E57]">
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
              href="/saved#barber-cards"
              className="text-xs font-semibold text-[#737A66] underline-offset-4 hover:underline"
            >
              Manage All
            </Link>
          </div>

          {data.barberCards.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-[#E7E3DA] bg-[#F7F5F0]/60 p-6 text-center">
              <ClipboardList className="mx-auto h-7 w-7 text-[#5F5E57]" aria-hidden="true" />
              <p className="mt-2 text-xs font-semibold text-[#20211F]">
                No saved Barber Cards yet
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-[#5F5E57]">
                Open any cut in Recommendations or the Catalogue and click &ldquo;Save Card&rdquo; for chair-ready specs.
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
                    <p className="text-sm font-semibold text-[#20211F]">
                      {card.title || card.hairstyleName}
                    </p>
                    {card.faceShapeEstimate && (
                      <span className="rounded-full bg-[#F7F5F0] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#737A66]">
                        {card.faceShapeEstimate}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[#5F5E57]">
                    Top: {card.topLength} · Sides: {card.sideStyle}
                  </p>
                  {card.barberNotes && (
                    <p className="mt-1 line-clamp-1 text-[11px] italic text-[#737A66]">
                      Note: {card.barberNotes}
                    </p>
                  )}
                  <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-[#5F5E57]">Saved {formatDate(card.createdAt)}</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditingCard(card)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#E7E3DA] bg-white px-2.5 py-1 font-semibold text-[#20211F] hover:border-[#B69A70]"
                      >
                        <Edit2 className="h-3 w-3" aria-hidden="true" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setViewingCard({
                            id: card._id,
                            shareToken: card.shareToken,
                            isPublicShared: card.isPublicShared,
                            name: card.title || card.hairstyleName,
                            category: "men_hair",
                            referenceImageUrl:
                              card.referenceImageUrl ||
                              "/images/placeholders/men-hair-placeholder.svg",
                            maintenanceLevel: card.maintenanceLevel || "medium",
                            confirmedFaceShape: card.faceShapeEstimate,
                            hairCharacteristics: card.hairCharacteristics,
                            hairColorTone: card.hairColorTone,
                            barberBlueprint: card.barberBlueprint,
                            tryOnJobId: card.tryOnJobId,
                            tryOnPreviewUrl: card.tryOnPreviewUrl,
                            barberSpec: {
                              topStyle: card.topStyle,
                              topLength: card.topLength,
                              sideStyle: card.sideStyle,
                              fadeType: card.fadeType,
                              backStyle: card.backStyle,
                              beardDetails: card.beardDetails,
                              stylingInstructions: card.stylingInstructions,
                            },
                          })
                        }
                        className="rounded-full bg-[#242521] px-2.5 py-1 font-semibold text-[#F7F5F0] hover:bg-[#2F312B]"
                      >
                        Open
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Saved Try-On Previews Lookbook */}
      <div className="rounded-2xl border border-[#E7E3DA] bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#737A66]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[#20211F]">Saved Try-On Previews</h2>
          </div>
          <Link
            href="/saved#lookbook"
            className="text-xs font-semibold text-[#737A66] underline-offset-4 hover:underline"
          >
            Manage Lookbook
          </Link>
        </div>

        {data.lookbook.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-[#E7E3DA] bg-[#F7F5F0]/60 p-6 text-center">
            <p className="text-xs font-semibold text-[#20211F]">No saved try-on previews yet</p>
            <p className="mt-1 text-[11px] text-[#5F5E57]">
              Open Virtual Try-On from any session and click &ldquo;Save to Lookbook&rdquo; to compare cuts before visiting a barber.
            </p>
          </div>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {data.lookbook.map((item) => (
              <div
                key={item.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-[#E7E3DA] bg-[#FCFBF8]"
              >
                <div className="relative h-36 bg-[#1A1B18]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.previewUrl}
                    alt={item.hairstyleName}
                    className="h-full w-full object-cover"
                  />
                  <span
                    className={`absolute left-2 top-2 rounded-full px-2 py-0.5 text-[9px] font-semibold uppercase ${
                      item.isLiveGenerative
                        ? "bg-[#B69A70] text-[#20211F]"
                        : "bg-[#242521]/85 text-[#F7F5F0]"
                    }`}
                  >
                    {item.isLiveGenerative ? "AI Preview" : "On-Device"}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-3">
                  <p className="truncate text-xs font-semibold text-[#20211F]">
                    {item.hairstyleName}
                  </p>
                  <p className="truncate text-[11px] text-[#5F5E57]">
                    {item.beardName} · {formatDate(item.createdAt)}
                  </p>
                  <div className="mt-2.5 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setViewingLookbook(item)}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-[#242521] px-2.5 py-1 text-[11px] font-semibold text-[#F7F5F0] hover:bg-[#2F312B]"
                    >
                      <Eye className="h-3 w-3 text-[#B69A70]" aria-hidden="true" />
                      Compare
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await fetch(`/api/tryon/${encodeURIComponent(item.id)}`, {
                          method: "DELETE",
                        });
                        if (res.ok) {
                          setData((prev) =>
                            prev
                              ? { ...prev, lookbook: prev.lookbook.filter((l) => l.id !== item.id) }
                              : prev
                          );
                        }
                      }}
                      aria-label={`Delete preview ${item.hairstyleName}`}
                      className="inline-flex items-center justify-center rounded-full border border-red-200 p-1 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <BarberCardModal style={viewingCard} onClose={() => setViewingCard(null)} />
      <EditBarberCardModal
        card={editingCard}
        onClose={() => setEditingCard(null)}
        onSaved={(updated) =>
          setData((prev) =>
            prev
              ? {
                  ...prev,
                  barberCards: prev.barberCards.map((c) => (c._id === updated._id ? updated : c)),
                }
              : prev
          )
        }
      />
      <LookbookComparisonModal
        item={viewingLookbook}
        onClose={() => setViewingLookbook(null)}
        onOpenBarberCard={(item) => {
          if (!item.barberSpec) return;
          setViewingCard({
            name: `${item.hairstyleName}${item.beardName && item.beardName !== "Clean-Shaven" ? ` + ${item.beardName}` : ""}`,
            category: "men_hair",
            referenceImageUrl: item.referenceImageUrl,
            maintenanceLevel: item.maintenanceLevel,
            confirmedFaceShape: item.confirmedFaceShape,
            sessionId: item.analysisId,
            hairstyleId: item.hairstyleId,
            beardStyleId: item.beardId,
            tryOnJobId: item.id,
            tryOnPreviewUrl: item.previewUrl,
            barberSpec: item.barberSpec,
          });
        }}
      />
    </div>
  );
}
