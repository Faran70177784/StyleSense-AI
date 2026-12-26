"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  BarChart3,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  MessageSquareText,
  QrCode,
  Scissors,
  Sparkles,
  ThumbsUp,
  Users,
  Wand2,
} from "lucide-react";

type RangeKey = "7d" | "30d" | "90d" | "all";

interface OverviewPayload {
  range: RangeKey;
  syncedAt: string;
  kpis: {
    totalUsers: number;
    newUsersInRange: number;
    activeUsers: number;
    suspendedUsers: number;
    adminCount: number;
    totalAnalyses: number;
    analysesInRange: number;
    feedbackTotal: number;
    feedbackAccurateCount: number;
    accuracySatisfactionPct: number | null;
    tryOnJobsTotal: number;
    fluxTryOnJobsTotal: number;
    tryOnsInRange: number;
    assistantThreadsTotal: number;
    assistantMessagesTotal: number;
    activePublicQrCards: number;
    totalStyles: number;
    activeStyles: number;
    totalCelebrities: number;
    activeCelebrities: number;
    auditLogCount: number;
    approvedSalons?: number;
    pendingSalonApplications?: number;
    salonOutboundClicks?: number;
  };
  charts: {
    usageTrend: Array<{ date: string; analyses: number; tryOns: number; signups: number }>;
    faceShapeBreakdown: Array<{ shape: string; count: number }>;
    tryOnModeBreakdown: { auto: number; manual: number; celebrity: number; onDevice: number };
    aiQualitySplit: {
      cloudflareLlmThreads: number;
      fallbackThreads: number;
      fluxCompleted: number;
      fluxFailed: number;
      fluxSuccessRatePct: number;
      feedbackAccurate: number;
      feedbackInaccurate: number;
    };
  };
  recentEvents: Array<{
    id: string;
    actorEmail: string;
    action: string;
    targetType: string;
    targetId: string;
    summary: string;
    createdAt: string;
  }>;
}

const RANGES: Array<{ key: RangeKey; label: string }> = [
  { key: "7d", label: "7D" },
  { key: "30d", label: "30D" },
  { key: "90d", label: "90D" },
  { key: "all", label: "All Time" },
];

export default function AdminOverviewPage() {
  const [range, setRange] = useState<RangeKey>("30d");
  const [data, setData] = useState<OverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadOverview = useCallback(async (targetRange: RangeKey) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/overview?range=${targetRange}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Unable to load admin telemetry.");
      setData(json as OverviewPayload);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load overview.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview(range);
  }, [range, loadOverview]);

  useEffect(() => {
    const onRefresh = () => void loadOverview(range);
    window.addEventListener("stylesense:admin-refresh", onRefresh);
    return () => window.removeEventListener("stylesense:admin-refresh", onRefresh);
  }, [range, loadOverview]);

  if (loading && !data) {
    return (
      <div className="flex min-h-[35vh] items-center justify-center gap-2 text-sm text-[#5F5E57]">
        <Loader2 className="h-5 w-5 animate-spin text-[#565C4B]" aria-hidden="true" />
        Loading live MongoDB analytics...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-red-300 bg-red-50 p-5 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200"
      >
        {error || "Admin overview unavailable."}
      </div>
    );
  }

  const { kpis, charts, recentEvents } = data;
  const rangeLabel = range === "all" ? "all time" : `last ${range.toUpperCase()}`;

  const kpiCards = [
    {
      label: "Total Users",
      value: kpis.totalUsers,
      delta: `+${kpis.newUsersInRange} in ${rangeLabel}`,
      sub: `${kpis.activeUsers} active · ${kpis.adminCount} admin · ${kpis.suspendedUsers} suspended`,
      icon: Users,
    },
    {
      label: "Face Analyses",
      value: kpis.totalAnalyses,
      delta: `+${kpis.analysesInRange} in ${rangeLabel}`,
      sub: "478-landmark geometric scans",
      icon: Activity,
    },
    {
      label: "AI Accuracy Satisfaction",
      value: kpis.accuracySatisfactionPct !== null ? `${kpis.accuracySatisfactionPct}%` : "N/A",
      delta: `${kpis.feedbackAccurateCount}/${kpis.feedbackTotal} positive`,
      sub: "Persisted user accuracy feedback",
      icon: ThumbsUp,
    },
    {
      label: "FLUX.2 Try-On Renders",
      value: kpis.fluxTryOnJobsTotal,
      delta: `+${kpis.tryOnsInRange} jobs in ${rangeLabel}`,
      sub: `${charts.aiQualitySplit.fluxSuccessRatePct}% completion rate`,
      icon: Wand2,
    },
    {
      label: "AI Stylist Messages",
      value: kpis.assistantMessagesTotal,
      delta: `${kpis.assistantThreadsTotal} threads`,
      sub: "Grounded multi-turn consultations",
      icon: MessageSquareText,
    },
    {
      label: "Active Public QR Links",
      value: kpis.activePublicQrCards,
      delta: "Zero-PII shared",
      sub: "Revocable barber blueprints",
      icon: QrCode,
    },
    {
      label: "Active Catalogue",
      value: `${kpis.activeStyles + kpis.activeCelebrities}`,
      delta: `${kpis.activeStyles}/${kpis.totalStyles} Styles · ${kpis.activeCelebrities}/${kpis.totalCelebrities} Celebs`,
      sub: "Curated CMS inventory",
      icon: Scissors,
    },
    {
      label: "Pakistan Salons & Clicks",
      value: `${kpis.approvedSalons ?? 0}`,
      delta: `${kpis.salonOutboundClicks ?? 0} clicks · ${kpis.pendingSalonApplications ?? 0} pending`,
      sub: "Verified PK booking partners",
      icon: MapPin,
    },
  ];

  // Usage Trend SVG math
  const trendSlice = charts.usageTrend.slice(-14);
  const maxTrendVal = Math.max(
    1,
    ...trendSlice.map((d) => Math.max(d.analyses, d.tryOns, d.signups))
  );
  const maxShapeCount = Math.max(1, ...charts.faceShapeBreakdown.map((s) => s.count));

  const modeRows = [
    { label: "Auto AI Mode", count: charts.tryOnModeBreakdown.auto, color: "#D7BE96" },
    { label: "Manual Mix Mode", count: charts.tryOnModeBreakdown.manual, color: "#737A66" },
    { label: "Celebrity Multi-Ref", count: charts.tryOnModeBreakdown.celebrity, color: "#B69A70" },
    { label: "On-Device Preview", count: charts.tryOnModeBreakdown.onDevice, color: "#8C8A82" },
  ];
  const totalModes = Math.max(1, modeRows.reduce((acc, r) => acc + r.count, 0));

  const totalThreads = Math.max(
    1,
    charts.aiQualitySplit.cloudflareLlmThreads + charts.aiQualitySplit.fallbackThreads
  );
  const cloudflarePct = Math.round((charts.aiQualitySplit.cloudflareLlmThreads / totalThreads) * 100);

  return (
    <div className="space-y-6">
      {/* Time Range Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#20211F]">
            Executive Telemetry &amp; Analytics
          </h2>
          <p className="text-xs text-[#5F5E57]">
            Real-time MongoDB aggregations · Zero private photos or raw selfies exposed.
          </p>
        </div>

        <div
          role="group"
          aria-label="Analytics time range"
          className="inline-flex gap-1 rounded-2xl border border-[#E7E3DA] bg-white p-1"
        >
          {RANGES.map((r) => (
            <button
              key={r.key}
              type="button"
              onClick={() => setRange(r.key)}
              data-range-btn={r.key}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                range === r.key
                  ? "bg-[#242521] text-white"
                  : "text-[#5F5E57] hover:text-[#20211F]"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Strip with Period Deltas */}
      <section aria-label="Executive KPIs" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map(({ label, value, delta, sub, icon: Icon }) => (
          <div
            key={label}
            className="rounded-2xl border border-[#E7E3DA] bg-white p-5 shadow-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5F5E57]">
                {label}
              </p>
              <Icon className="h-4 w-4 text-[#565C4B]" aria-hidden="true" />
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <p className="font-display text-3xl font-semibold text-[#20211F]">{value}</p>
              <span className="rounded-full bg-[#F7F5F0] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#565C4B]">
                {delta}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-[#5F5E57]">{sub}</p>
          </div>
        ))}
      </section>

      {/* Interactive SVG Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Chart 1: Daily Usage Trend */}
        <section className="min-w-0 rounded-3xl border border-[#E7E3DA] bg-white p-5 shadow-xs sm:p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-[#565C4B]" aria-hidden="true" />
              <h3 className="font-display text-xl font-semibold text-[#20211F]">
                Daily Usage Trend (Last 14 Days)
              </h3>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-[#5F5E57]">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#D7BE96]" /> Analyses
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#737A66]" /> Try-Ons
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#8C6A2E]" /> Signups
              </span>
            </div>
          </div>

          <div className="mt-5 w-full overflow-hidden">
            <svg
              viewBox="0 0 560 180"
              role="img"
              aria-label="Daily Analyses, Try-Ons, and Signups bar chart"
              className="h-44 w-full"
            >
              {[0, 0.5, 1].map((ratio) => {
                const y = 148 - ratio * 124;
                return (
                  <g key={ratio}>
                    <line
                      x1="28"
                      y1={y}
                      x2="552"
                      y2={y}
                      stroke="currentColor"
                      strokeOpacity="0.12"
                      strokeDasharray="3 3"
                    />
                    <text
                      x="22"
                      y={y + 4}
                      textAnchor="end"
                      fontSize="9"
                      fill="currentColor"
                      opacity="0.55"
                    >
                      {Math.round(maxTrendVal * ratio)}
                    </text>
                  </g>
                );
              })}

              {trendSlice.map((day, idx) => {
                const slotW = 520 / Math.max(1, trendSlice.length);
                const x0 = 32 + idx * slotW;
                const barW = Math.max(4, Math.floor((slotW - 8) / 3));
                const hA = Math.max(2, Math.round((day.analyses / maxTrendVal) * 124));
                const hT = Math.max(2, Math.round((day.tryOns / maxTrendVal) * 124));
                const hS = Math.max(2, Math.round((day.signups / maxTrendVal) * 124));
                return (
                  <g key={day.date}>
                    <rect x={x0} y={148 - hA} width={barW} height={hA} rx="2" fill="#D7BE96">
                      <title>{`${day.date}: ${day.analyses} analyses`}</title>
                    </rect>
                    <rect x={x0 + barW + 1} y={148 - hT} width={barW} height={hT} rx="2" fill="#737A66">
                      <title>{`${day.date}: ${day.tryOns} try-ons`}</title>
                    </rect>
                    <rect x={x0 + (barW + 1) * 2} y={148 - hS} width={barW} height={hS} rx="2" fill="#8C6A2E">
                      <title>{`${day.date}: ${day.signups} signups`}</title>
                    </rect>
                    {idx % 2 === 0 && (
                      <text
                        x={x0 + barW * 1.5}
                        y="166"
                        textAnchor="middle"
                        fontSize="8.5"
                        fill="currentColor"
                        opacity="0.6"
                      >
                        {day.date.slice(5)}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        </section>

        {/* Chart 2: AI Quality & Fallback Split */}
        <section className="min-w-0 rounded-3xl border border-[#E7E3DA] bg-white p-5 shadow-xs sm:p-6 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-[#565C4B]" aria-hidden="true" />
              <h3 className="font-display text-xl font-semibold text-[#20211F]">
                AI Quality &amp; Fallback Split
              </h3>
            </div>
            <Link
              href="/admin/health"
              className="text-xs font-semibold text-[#565C4B] underline underline-offset-4"
            >
              Diagnostics →
            </Link>
          </div>

          <div className="mt-5 space-y-4 text-xs">
            <div className="rounded-2xl border border-[#E7E3DA] bg-[#FCFBF8] p-3.5">
              <div className="flex justify-between font-semibold text-[#20211F]">
                <span>Cloudflare LLM vs Deterministic Fallback</span>
                <span className="font-mono">{cloudflarePct}% Live LLM</span>
              </div>
              <div className="mt-2 flex h-2.5 w-full overflow-hidden rounded-full bg-[#E7E3DA] dark:bg-[#2A2C27]">
                <div className="h-full bg-[#D7BE96]" style={{ width: `${cloudflarePct}%` }} />
                <div
                  className="h-full bg-[#737A66]"
                  style={{ width: `${Math.max(0, 100 - cloudflarePct)}%` }}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-[#5F5E57]">
                {charts.aiQualitySplit.cloudflareLlmThreads} live LLM threads ·{" "}
                {charts.aiQualitySplit.fallbackThreads} deterministic fallback threads
              </p>
            </div>

            <div className="rounded-2xl border border-[#E7E3DA] bg-[#FCFBF8] p-3.5">
              <div className="flex justify-between font-semibold text-[#20211F]">
                <span>FLUX.2 Klein 4B Render Success</span>
                <span className="font-mono">{charts.aiQualitySplit.fluxSuccessRatePct}%</span>
              </div>
              <p className="mt-1 text-[11px] text-[#5F5E57]">
                {charts.aiQualitySplit.fluxCompleted} completed · {charts.aiQualitySplit.fluxFailed}{" "}
                failed
              </p>
            </div>

            <div className="rounded-2xl border border-[#E7E3DA] bg-[#FCFBF8] p-3.5">
              <div className="flex justify-between font-semibold text-[#20211F]">
                <span>User Accuracy Feedback</span>
                <span className="font-mono">
                  {kpis.accuracySatisfactionPct !== null ? `${kpis.accuracySatisfactionPct}%` : "N/A"}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-[#5F5E57]">
                {charts.aiQualitySplit.feedbackAccurate} accurate ·{" "}
                {charts.aiQualitySplit.feedbackInaccurate} flagged for improvement
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Face Shape & Mode Mix + Recent Platform Events */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-3xl border border-[#E7E3DA] bg-white p-6 shadow-xs lg:col-span-6">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#565C4B]" aria-hidden="true" />
            <h3 className="font-display text-xl font-semibold text-[#20211F]">
              Face Shape &amp; Try-On Mode Mix
            </h3>
          </div>

          <div className="mt-4 space-y-2.5">
            {charts.faceShapeBreakdown.length === 0 ? (
              <p className="text-xs text-[#5F5E57]">No confirmed face-shape sessions in this window.</p>
            ) : (
              charts.faceShapeBreakdown.map((row) => {
                const pct = Math.max(8, Math.round((row.count / maxShapeCount) * 100));
                return (
                  <div key={row.shape} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold capitalize text-[#20211F]">{row.shape}</span>
                      <span className="font-mono text-[#5F5E57]">{row.count}</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#F1EEE7] dark:bg-[#2A2C27]">
                      <div className="h-full rounded-full bg-[#B69A70]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2 border-t border-[#E7E3DA] pt-4 text-xs">
            {modeRows.map((m) => (
              <div key={m.label} className="rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] p-2.5">
                <p className="text-[11px] text-[#5F5E57]">{m.label}</p>
                <p className="mt-0.5 font-mono text-sm font-semibold text-[#20211F]">
                  {m.count}{" "}
                  <span className="text-[10px] font-normal text-[#5F5E57]">
                    ({Math.round((m.count / totalModes) * 100)}%)
                  </span>
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Recent Platform Events Feed */}
        <section className="rounded-3xl border border-[#E7E3DA] bg-white p-6 shadow-xs lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-[#565C4B]" aria-hidden="true" />
              <h3 className="font-display text-xl font-semibold text-[#20211F]">
                Recent Platform Events
              </h3>
            </div>
            <Link
              href="/admin/audit"
              className="text-xs font-semibold text-[#565C4B] underline underline-offset-4"
            >
              Full Audit Log →
            </Link>
          </div>

          {recentEvents.length === 0 ? (
            <p className="mt-5 text-xs text-[#5F5E57]">No administrative events recorded yet.</p>
          ) : (
            <ul className="mt-4 space-y-2.5">
              {recentEvents.map((ev) => (
                <li
                  key={ev.id}
                  className="rounded-2xl border border-[#E7E3DA] bg-[#FCFBF8] px-3.5 py-2.5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="rounded-full bg-[#B69A70]/20 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#6C5839] dark:text-[#E5CFA9]">
                      {ev.action}
                    </span>
                    <time className="font-mono text-[10px] text-[#5F5E57]">
                      {new Date(ev.createdAt).toLocaleString()}
                    </time>
                  </div>
                  <p className="mt-1 font-medium text-[#20211F]">{ev.summary}</p>
                  <p className="font-mono text-[10px] text-[#5F5E57]">Actor: {ev.actorEmail}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
