"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Camera,
  Bookmark,
  Sparkles,
  History,
  Scissors,
  ArrowRight,
  Loader2,
  AlertCircle,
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
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [profileRes, historyRes] = await Promise.all([
          fetch("/api/profile"),
          fetch("/api/history?page=1&limit=5"),
        ]);

        if (!profileRes.ok || !historyRes.ok) {
          throw new Error("Could not load dashboard data.");
        }

        const [profileJson, historyJson] = await Promise.all([
          profileRes.json(),
          historyRes.json(),
        ]);

        if (active) {
          setData({
            profile: profileJson.profile,
            stats: historyJson.stats,
            sessions: historyJson.sessions,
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
      <div className="flex min-h-[50vh] items-center justify-center gap-2 text-sm text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-teal-600" />
        Loading your grooming dashboard...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        <div className="flex items-center gap-2 font-semibold">
          <AlertCircle className="h-4 w-4" />
          Dashboard Unavailable
        </div>
        <p className="mt-1 text-xs">{error || "Please try refreshing the page."}</p>
      </div>
    );
  }

  const quota = data.profile?.dailyQuota;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl bg-slate-900 p-6 text-white sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold tracking-wider uppercase text-teal-300">
            Personal Styling Studio
          </p>
          <h1 className="mt-1 text-2xl font-bold">
            Welcome back, {data.profile?.name || "Stylist"}
          </h1>
          {quota && (
            <p className="mt-1 text-xs text-slate-300">
              Daily Quotas: {quota.analysisUsed}/{quota.analysisLimit} Analyses ·{" "}
              {quota.colorPreviewUsed ?? 0}/{quota.colorPreviewLimit ?? 15} Saved Colour Previews ·{" "}
              {quota.tryOnUsed}/{quota.tryOnLimit} Experimental AI Try-Ons
            </p>
          )}
        </div>
        <Link
          href="/analyze"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-500 px-5 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-teal-400"
        >
          <Camera className="h-4 w-4" />
          Start New Analysis
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          {
            label: "Total Analyses",
            value: String(data.stats.totalAnalyses),
            icon: Camera,
            sub: "Uploaded sessions",
          },
          {
            label: "Saved Styles",
            value: String(data.stats.savedStylesCount),
            icon: Bookmark,
            sub: "Hairstyles & beards",
          },
          {
            label: "Favourite Try-Ons",
            value: String(data.stats.favouriteTryOnsCount),
            icon: Sparkles,
            sub: "Saved previews",
          },
          {
            label: "Detected Shape",
            value: data.stats.mostFrequentFaceShape
              ? data.stats.mostFrequentFaceShape.toUpperCase()
              : "—",
            icon: Scissors,
            sub: "Most frequent",
          },
        ].map(({ label, value, icon: Icon, sub }) => (
          <div key={label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500">{label}</p>
              <Icon className="h-4 w-4 text-teal-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
            <p className="mt-0.5 text-[11px] text-slate-400">{sub}</p>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Link
          href="/catalogue/hairstyles"
          className="group flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 hover:border-teal-300"
        >
          <div>
            <p className="text-sm font-bold text-slate-900">Hairstyle Catalogue</p>
            <p className="text-xs text-slate-500">Explore men&apos;s &amp; women&apos;s cuts</p>
          </div>
          <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-teal-700" />
        </Link>
        <Link
          href="/catalogue/beards"
          className="group flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 hover:border-teal-300"
        >
          <div>
            <p className="text-sm font-bold text-slate-900">Beard Catalogue</p>
            <p className="text-xs text-slate-500">Compare stubble, boxed &amp; full beards</p>
          </div>
          <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-teal-700" />
        </Link>
        <Link
          href="/settings"
          className="group flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 hover:border-teal-300"
        >
          <div>
            <p className="text-sm font-bold text-slate-900">Styling Preferences</p>
            <p className="text-xs capitalize text-slate-500">
              {data.profile?.preferences.maintenanceLevel || "medium"} maintenance ·{" "}
              {data.profile?.preferences.styleVibe || "modern"}
            </p>
          </div>
          <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-teal-700" />
        </Link>
      </div>

      {/* Recent Analyses */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-teal-700" />
            <h2 className="text-base font-bold text-slate-900">Recent Analyses</h2>
          </div>
          <Link href="/history" className="text-xs font-semibold text-teal-700 hover:underline">
            View All
          </Link>
        </div>

        {data.sessions.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
            <Camera className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-2 text-sm font-semibold text-slate-800">No analyses yet</p>
            <p className="mt-1 text-xs text-slate-500">
              Upload a front-facing photo to begin your personalized hairstyle &amp; beard workflow.
            </p>
            <Link
              href="/analyze"
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Upload Your First Photo
            </Link>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100">
            {data.sessions.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 py-3">
                <div className="flex items-center gap-3">
                  {s.sourceImageUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={s.sourceImageUrl}
                      alt="Uploaded analysis photo"
                      className="h-12 w-12 rounded-xl object-cover ring-1 ring-slate-200"
                    />
                  ) : (
                    <div
                      title="Ephemeral session (photo not stored)"
                      className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500 ring-1 ring-slate-200"
                    >
                      <Camera className="h-5 w-5" />
                    </div>
                  )}
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {s.topStyleName || "Uploaded Photo Session"}
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatDate(s.createdAt)} · Status:{" "}
                      <span className="capitalize">{s.status.replace("_", " ")}</span>
                      {s.confirmedFaceShape ? ` · Shape: ${s.confirmedFaceShape}` : ""}
                    </p>
                  </div>
                </div>
                <Link
                  href={`/history?session=${s.id}`}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Open
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
