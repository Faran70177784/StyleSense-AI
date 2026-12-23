"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  CheckCircle2,
  Database,
  Loader2,
  MessageSquareText,
  QrCode,
  Scissors,
  Sparkles,
  ThumbsUp,
  Users,
  Wand2,
  XCircle,
} from "lucide-react";

interface OverviewPayload {
  kpis: {
    totalUsers: number;
    activeUsers: number;
    suspendedUsers: number;
    adminCount: number;
    totalAnalyses: number;
    recentAnalyses7d: number;
    feedbackTotal: number;
    feedbackAccurateCount: number;
    accuracySatisfactionPct: number | null;
    tryOnJobsTotal: number;
    fluxTryOnJobsTotal: number;
    recentTryOn7d: number;
    assistantThreadsTotal: number;
    activePublicQrCards: number;
    totalStyles: number;
    activeStyles: number;
    totalCelebrities: number;
    activeCelebrities: number;
    auditLogCount: number;
  };
  readiness: {
    databaseConfigured: boolean;
    databaseConnected: boolean;
    databaseLatencyMs: number;
    cloudflareAiConfigured: boolean;
    fluxTryOnProviderConfigured: boolean;
    fluxTryOnFlagEnabled: boolean;
    cloudinaryConfigured: boolean;
    geminiConfigured: boolean;
    cronConfigured: boolean;
  };
  activity: {
    faceShapeBreakdown: Array<{ shape: string; count: number }>;
  };
}

export default function AdminOverviewPage() {
  const [data, setData] = useState<OverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/admin/overview", { cache: "no-store" })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Unable to load admin telemetry.");
        return json as OverviewPayload;
      })
      .then((json) => {
        if (active) setData(json);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load overview.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[35vh] items-center justify-center gap-2 text-sm text-[#5F5E57]">
        <Loader2 className="h-5 w-5 animate-spin text-[#565C4B]" aria-hidden="true" />
        Loading live MongoDB telemetry...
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

  const { kpis, readiness, activity } = data;
  const maxShapeCount = Math.max(1, ...activity.faceShapeBreakdown.map((s) => s.count));

  const kpiCards = [
    {
      label: "Total Users",
      value: kpis.totalUsers,
      sub: `${kpis.activeUsers} active · ${kpis.adminCount} admin · ${kpis.suspendedUsers} suspended`,
      icon: Users,
    },
    {
      label: "Total Analyses",
      value: kpis.totalAnalyses,
      sub: `${kpis.recentAnalyses7d} in last 7 days`,
      icon: Activity,
    },
    {
      label: "AI Accuracy Satisfaction",
      value: kpis.accuracySatisfactionPct !== null ? `${kpis.accuracySatisfactionPct}%` : "N/A",
      sub: `${kpis.feedbackAccurateCount} / ${kpis.feedbackTotal} positive feedback`,
      icon: ThumbsUp,
    },
    {
      label: "FLUX.2 Try-On Jobs",
      value: kpis.fluxTryOnJobsTotal,
      sub: `${kpis.tryOnJobsTotal} total try-ons · ${kpis.recentTryOn7d} in 7d`,
      icon: Wand2,
    },
    {
      label: "AI Stylist Threads",
      value: kpis.assistantThreadsTotal,
      sub: "Grounded multi-turn consultations",
      icon: MessageSquareText,
    },
    {
      label: "Active Public QR Cards",
      value: kpis.activePublicQrCards,
      sub: "Zero-PII shared barber blueprints",
      icon: QrCode,
    },
    {
      label: "Catalogue Inventory",
      value: `${kpis.activeStyles}/${kpis.totalStyles} · ${kpis.activeCelebrities}/${kpis.totalCelebrities}`,
      sub: "Styles · Celebrities active",
      icon: Scissors,
    },
  ];

  const readinessItems = [
    {
      label: "MongoDB Atlas Cluster0",
      ok: readiness.databaseConnected,
      detail: readiness.databaseConnected ? `Connected (${readiness.databaseLatencyMs} ms ping)` : "Disconnected",
    },
    {
      label: "Cloudflare Workers AI (Llama 3.1)",
      ok: readiness.cloudflareAiConfigured,
      detail: readiness.cloudflareAiConfigured ? "Credentials Active" : "Fallback Mode",
    },
    {
      label: "FLUX.2 Klein 4B Try-On",
      ok: readiness.fluxTryOnProviderConfigured && readiness.fluxTryOnFlagEnabled,
      detail:
        readiness.fluxTryOnProviderConfigured && readiness.fluxTryOnFlagEnabled
          ? "Live Multi-Reference Ready"
          : readiness.fluxTryOnProviderConfigured
          ? "Paused via SystemConfig Flag"
          : "Env Disabled",
    },
    {
      label: "Cron Deletion Worker",
      ok: readiness.cronConfigured,
      detail: readiness.cronConfigured ? "CRON_SECRET Configured" : "Unconfigured",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Executive KPI Grid */}
      <section aria-label="Executive KPIs" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map(({ label, value, sub, icon: Icon }) => (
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
            <p className="font-display mt-2 text-3xl font-semibold text-[#20211F]">{value}</p>
            <p className="mt-1 text-xs text-[#5F5E57]">{sub}</p>
          </div>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Live System Readiness */}
        <section className="rounded-3xl border border-[#E7E3DA] bg-white p-6 shadow-xs lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Database className="h-5 w-5 text-[#565C4B]" aria-hidden="true" />
              <h2 className="font-display text-xl font-semibold text-[#20211F]">
                Live System Readiness
              </h2>
            </div>
            <Link
              href="/admin/config"
              className="text-xs font-semibold text-[#565C4B] underline underline-offset-4 hover:text-[#20211F]"
            >
              Manage Flags →
            </Link>
          </div>

          <ul className="mt-4 space-y-3">
            {readinessItems.map((item) => (
              <li
                key={item.label}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#E7E3DA] bg-[#FCFBF8] px-4 py-3 text-xs"
              >
                <div className="flex items-center gap-2.5">
                  {item.ok ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  ) : (
                    <XCircle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                  )}
                  <span className="font-semibold text-[#20211F]">{item.label}</span>
                </div>
                <span className="text-right font-mono text-[11px] text-[#5F5E57]">
                  {item.detail}
                </span>
              </li>
            ))}
          </ul>
        </section>

        {/* Privacy-Safe Feature & Face-Shape Breakdown */}
        <section className="rounded-3xl border border-[#E7E3DA] bg-white p-6 shadow-xs lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-[#565C4B]" aria-hidden="true" />
              <h2 className="font-display text-xl font-semibold text-[#20211F]">
                Privacy-Safe Activity Breakdown
              </h2>
            </div>
            <span className="rounded-full bg-[#F7F5F0] px-2.5 py-0.5 text-[10px] font-semibold text-[#5F5E57]">
              Metadata Only · 0 Raw Selfies
            </span>
          </div>

          <p className="mt-1 text-xs text-[#5F5E57]">
            Aggregated face-shape distribution across confirmed analysis sessions ({kpis.auditLogCount}{" "}
            immutable admin audit entries recorded).
          </p>

          {activity.faceShapeBreakdown.length === 0 ? (
            <p className="mt-6 rounded-2xl border border-dashed border-[#E7E3DA] p-6 text-center text-xs text-[#5F5E57]">
              No confirmed face-shape sessions recorded yet.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {activity.faceShapeBreakdown.map((row) => {
                const pct = Math.max(8, Math.round((row.count / maxShapeCount) * 100));
                return (
                  <div key={row.shape} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold capitalize text-[#20211F]">{row.shape}</span>
                      <span className="font-mono text-[#5F5E57]">{row.count} sessions</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#F1EEE7] dark:bg-[#2A2C27]">
                      <div
                        className="h-full rounded-full bg-[#B69A70]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
