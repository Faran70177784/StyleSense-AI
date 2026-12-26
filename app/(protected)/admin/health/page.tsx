"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Database,
  Gauge,
  HeartPulse,
  Loader2,
  Play,
  Trash2,
  XCircle,
} from "lucide-react";

interface HealthProbePayload {
  checkedAt: string;
  probes: {
    mongodb: {
      ok: boolean;
      latencyMs: number;
      collections: Record<string, number>;
    };
    cloudflareLlm: { ok: boolean; model: string; status: string };
    fluxTryOn: { ok: boolean; model: string; status: string };
    authJs: { ok: boolean; status: string };
    cron: { ok: boolean; status: string };
    optionalServices: { cloudinaryConfigured: boolean; geminiConfigured: boolean };
  };
  rateLimitBuckets: Array<{
    id: string;
    keyPreview: string;
    category: string;
    count: number;
    expiresAt: string;
    remainingSec: number;
  }>;
}

export default function AdminHealthPage() {
  const [data, setData] = useState<HealthProbePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [probing, setProbing] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const loadHealth = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/health-probe", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Unable to load system health.");
      setData(json as HealthProbePayload);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load diagnostics.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHealth();
  }, [loadHealth]);

  async function runDiagnostics() {
    setProbing(true);
    setNotice("");
    setError("");
    try {
      const res = await fetch("/api/admin/health-probe", { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Diagnostics probe failed.");
      setData(json as HealthProbePayload);
      setNotice(`Live diagnostics completed cleanly (Atlas ping: ${json.probes.mongodb.latencyMs}ms).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Diagnostics failed.");
    } finally {
      setProbing(false);
    }
  }

  async function clearBucket(id: string, keyPreview: string) {
    setNotice("");
    setError("");
    const res = await fetch(`/api/admin/health-probe?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Unable to clear rate-limit bucket.");
      return;
    }
    setData((prev) =>
      prev
        ? { ...prev, rateLimitBuckets: prev.rateLimitBuckets.filter((b) => b.id !== id) }
        : prev
    );
    setNotice(`Cleared rate-limit bucket ${keyPreview} and recorded in Audit Log.`);
  }

  if (loading && !data) {
    return (
      <div className="flex min-h-[35vh] items-center justify-center gap-2 text-sm text-[#5F5E57]">
        <Loader2 className="h-5 w-5 animate-spin text-[#565C4B]" aria-hidden="true" />
        Running system diagnostics...
      </div>
    );
  }

  if (error && !data) {
    return (
      <div role="alert" className="rounded-2xl border border-red-300 bg-red-50 p-5 text-sm text-red-800">
        {error}
      </div>
    );
  }

  const probes = data!.probes;
  const probeCards = [
    {
      title: "MongoDB Atlas Cluster0",
      ok: probes.mongodb.ok,
      detail: `${probes.mongodb.latencyMs} ms live ping`,
    },
    {
      title: "Cloudflare Workers AI (Llama 3.1)",
      ok: probes.cloudflareLlm.ok,
      detail: `${probes.cloudflareLlm.status} · ${probes.cloudflareLlm.model}`,
    },
    {
      title: "FLUX.2 Klein 4B Try-On",
      ok: probes.fluxTryOn.ok,
      detail: `${probes.fluxTryOn.status}`,
    },
    {
      title: "Auth.js Session Engine",
      ok: probes.authJs.ok,
      detail: probes.authJs.status,
    },
    {
      title: "Cron Deletion Worker",
      ok: probes.cron.ok,
      detail: probes.cron.status,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <HeartPulse className="h-5 w-5 text-[#565C4B]" aria-hidden="true" />
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#20211F]">
              AI Operations, Health Probes &amp; Rate-Limit Monitor
            </h2>
            <p className="text-xs text-[#5F5E57]">
              Last probed: {new Date(data!.checkedAt).toLocaleString()}
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={probing}
          onClick={runDiagnostics}
          data-testid="run-live-diagnostics"
          className="inline-flex items-center gap-2 rounded-full bg-[#242521] px-5 py-2.5 text-xs font-semibold text-[#F7F5F0] transition hover:bg-[#2F312B] disabled:opacity-60"
        >
          {probing ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Play className="h-3.5 w-3.5 text-[#D7BE96]" aria-hidden="true" />
          )}
          {probing ? "Probing Services..." : "Run Live Diagnostics"}
        </button>
      </div>

      {notice && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          {notice}
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs text-red-800">
          {error}
        </div>
      )}

      {/* Diagnostics Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {probeCards.map((p) => (
          <div key={p.title} className="rounded-2xl border border-[#E7E3DA] bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-[#20211F]">{p.title}</p>
              {p.ok ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <XCircle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              )}
            </div>
            <p className="mt-2 font-mono text-xs text-[#5F5E57]">{p.detail}</p>
          </div>
        ))}
      </div>

      {/* MongoDB Collection Counts */}
      <section className="rounded-3xl border border-[#E7E3DA] bg-white p-6 shadow-xs">
        <div className="flex items-center gap-2">
          <Database className="h-5 w-5 text-[#565C4B]" aria-hidden="true" />
          <h3 className="font-display text-xl font-semibold text-[#20211F]">
            MongoDB Atlas Collection Inventory
          </h3>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Object.entries(probes.mongodb.collections).map(([col, count]) => (
            <div key={col} className="rounded-2xl border border-[#E7E3DA] bg-[#FCFBF8] p-3.5">
              <p className="font-mono text-[11px] uppercase text-[#5F5E57]">{col}</p>
              <p className="font-display mt-1 text-2xl font-semibold text-[#20211F]">{count}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Rate-Limit Pressure Panel */}
      <section className="rounded-3xl border border-[#E7E3DA] bg-white p-6 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Gauge className="h-5 w-5 text-[#565C4B]" aria-hidden="true" />
            <div>
              <h3 className="font-display text-xl font-semibold text-[#20211F]">
                Live Rate-Limit Pressure ({data!.rateLimitBuckets.length} Active Buckets)
              </h3>
              <p className="text-xs text-[#5F5E57]">
                Anonymized keys from MongoDB TTL `RateLimit` collection. Clear stuck buckets for support.
              </p>
            </div>
          </div>
        </div>

        {data!.rateLimitBuckets.length === 0 ? (
          <p className="mt-4 rounded-2xl border border-dashed border-[#E7E3DA] p-6 text-center text-xs text-[#5F5E57]">
            No active rate-limit buckets right now — zero throttle pressure.
          </p>
        ) : (
          <div className="mt-4 space-y-2.5">
            {data!.rateLimitBuckets.map((b) => (
              <div
                key={b.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-[#E7E3DA] bg-[#FCFBF8] p-4 sm:flex-row sm:items-center"
              >
                <div className="space-y-0.5 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#B69A70]/20 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#6C5839] dark:text-[#E5CFA9]">
                      {b.category}
                    </span>
                    <span className="font-mono font-semibold text-[#20211F]">{b.keyPreview}</span>
                  </div>
                  <p className="text-[#5F5E57]">
                    Hits: <strong className="text-[#20211F]">{b.count}</strong> · Expires in{" "}
                    <span className="font-mono">{Math.ceil(b.remainingSec / 60)}m</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => clearBucket(b.id, b.keyPreview)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#E7E3DA] bg-white px-3.5 py-2 text-xs font-semibold text-[#20211F] hover:border-[#B69A70]"
                >
                  <Trash2 className="h-3.5 w-3.5 text-[#565C4B]" aria-hidden="true" />
                  Clear Stuck Bucket
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
