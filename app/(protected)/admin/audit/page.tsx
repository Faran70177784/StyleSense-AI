"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, FileClock, Loader2, Search } from "lucide-react";

interface AuditRow {
  id: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  changesSummary?: string | null;
  createdAt: string;
}

const TARGET_FILTERS = [
  { value: "", label: "All Targets" },
  { value: "system_config", label: "System Config" },
  { value: "user", label: "Users" },
  { value: "style", label: "Styles" },
  { value: "celebrity", label: "Celebrities" },
  { value: "barber_card", label: "QR Barber Cards" },
  { value: "salon", label: "Pakistan Salons" },
  { value: "rate_limit", label: "Rate Limits" },
];

export default function AdminAuditPage() {
  const [logs, setLogs] = useState<AuditRow[]>([]);
  const [targetType, setTargetType] = useState("");
  const [actor, setActor] = useState("");
  const [search, setSearch] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const buildQueryString = useCallback(() => {
    const params = new URLSearchParams({ limit: "60" });
    if (targetType) params.set("targetType", targetType);
    if (actor.trim()) params.set("actor", actor.trim());
    if (search.trim()) params.set("search", search.trim());
    if (fromDate) params.set("from", fromDate);
    if (toDate) params.set("to", toDate);
    return params.toString();
  }, [targetType, actor, search, fromDate, toDate]);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/audit?${buildQueryString()}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Unable to load audit log.");
      setLogs(json.logs ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load audit log.");
    } finally {
      setLoading(false);
    }
  }, [buildQueryString]);

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchLogs();
    }, 150);
    return () => clearTimeout(t);
  }, [fetchLogs]);

  const qs = buildQueryString();

  return (
    <section className="rounded-3xl border border-[#E7E3DA] bg-white p-6 shadow-xs">
      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div className="flex items-center gap-2">
          <FileClock className="h-5 w-5 text-[#565C4B]" aria-hidden="true" />
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#20211F]">
              Immutable Admin Audit Log &amp; Exports
            </h2>
            <p className="text-xs text-[#5F5E57]">
              Append-only compliance trail of every configuration, CMS, moderation, and governance mutation.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href={`/api/admin/audit/export?format=csv&${qs}`}
            download="stylesense-audit.csv"
            data-testid="export-audit-csv"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3.5 py-2 text-xs font-semibold text-[#20211F] hover:border-[#B69A70]"
          >
            <Download className="h-3.5 w-3.5 text-[#565C4B]" aria-hidden="true" />
            Export CSV
          </a>
          <a
            href={`/api/admin/audit/export?format=json&${qs}`}
            download="stylesense-audit.json"
            data-testid="export-audit-json"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3.5 py-2 text-xs font-semibold text-[#20211F] hover:border-[#B69A70]"
          >
            <Download className="h-3.5 w-3.5 text-[#565C4B]" aria-hidden="true" />
            Export JSON
          </a>
        </div>
      </div>

      {/* Filters */}
      <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5F5E57]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search action or summary..."
            className="w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] py-2 pl-9 pr-3 text-xs text-[#20211F]"
          />
        </div>
        <input
          type="text"
          value={actor}
          onChange={(e) => setActor(e.target.value)}
          placeholder="Filter by actor email..."
          className="rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-xs text-[#20211F]"
        />
        <input
          type="date"
          aria-label="From date"
          value={fromDate}
          onChange={(e) => setFromDate(e.target.value)}
          className="rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-xs text-[#20211F]"
        />
        <input
          type="date"
          aria-label="To date"
          value={toDate}
          onChange={(e) => setToDate(e.target.value)}
          className="rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-xs text-[#20211F]"
        />
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {TARGET_FILTERS.map((f) => (
          <button
            key={f.value || "all"}
            type="button"
            onClick={() => setTargetType(f.value)}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              targetType === f.value
                ? "bg-[#242521] text-white"
                : "bg-[#F7F5F0] text-[#5F5E57] hover:text-[#20211F]"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {error && (
        <div role="alert" className="mt-4 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex min-h-[25vh] items-center justify-center gap-2 text-sm text-[#5F5E57]">
          <Loader2 className="h-5 w-5 animate-spin text-[#565C4B]" aria-hidden="true" />
          Loading audit trail...
        </div>
      ) : logs.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-[#E7E3DA] p-6 text-center text-xs text-[#5F5E57]">
          No audit entries match the current filter.
        </p>
      ) : (
        <div className="mt-4 space-y-2.5">
          {logs.map((entry) => (
            <div
              key={entry.id}
              className="flex flex-col justify-between gap-2 rounded-2xl border border-[#E7E3DA] bg-[#FCFBF8] p-4 sm:flex-row sm:items-center"
            >
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#B69A70]/20 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#6C5839] dark:text-[#E5CFA9]">
                    {entry.action}
                  </span>
                  <span className="font-mono text-[11px] text-[#5F5E57]">
                    {entry.targetType}:{entry.targetId}
                  </span>
                </div>
                <p className="text-xs font-medium text-[#20211F]">{entry.summary}</p>
                {entry.changesSummary && (
                  <p className="font-mono text-[11px] text-[#565C4B]">Diff: {entry.changesSummary}</p>
                )}
                <p className="font-mono text-[11px] text-[#5F5E57]">Actor: {entry.actorEmail}</p>
              </div>
              <time className="shrink-0 font-mono text-[11px] text-[#5F5E57]">
                {new Date(entry.createdAt).toLocaleString()}
              </time>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
