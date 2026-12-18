"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  History,
  Loader2,
  Search,
  Trash2,
} from "lucide-react";
import { FeedbackWidget } from "@/components/ui/FeedbackWidget";
import { formatDate } from "@/lib/utils";

interface SessionSummary {
  id: string;
  sourceImageUrl: string | null;
  status: string;
  confirmedFaceShape: string | null;
  topStyleName: string | null;
  createdAt: string;
}

export default function HistoryPage() {
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [q, setQ] = useState("");
  const [faceShapeFilter, setFaceShapeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function loadHistory(
    targetPage: number,
    query: string,
    shape: string,
    statusVal: string
  ) {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: String(targetPage), limit: "10" });
      if (query.trim()) params.set("q", query.trim());
      if (shape && shape !== "all") params.set("faceShape", shape);
      if (statusVal && statusVal !== "all") params.set("status", statusVal);

      const res = await fetch(`/api/history?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not load history.");
      setSessions(data.sessions || []);
      setTotalPages(data.pagination?.totalPages || 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load history.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadHistory(page, q, faceShapeFilter, statusFilter);
  }, [page, q, faceShapeFilter, statusFilter]);

  async function handleDelete(id: string) {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/analysis/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setSessions((prev) => prev.filter((s) => s.id !== id));
        if (expandedId === id) setExpandedId(null);
      }
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5F5E57]">
            Session Archive
          </p>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[#20211F]">
            Analysis History
          </h1>
          <p className="mt-1 text-sm text-[#5F5E57]">
            Search, filter by face shape or workflow status, submit feedback, or delete stored sessions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-52">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5F5E57]"
              aria-hidden="true"
            />
            <input
              id="history-search"
              name="historySearch"
              type="search"
              aria-label="Search analysis history by shape or style"
              value={q}
              onChange={(e) => {
                setPage(1);
                setQ(e.target.value);
              }}
              placeholder="Search style or shape..."
              className="w-full rounded-full border border-[#E7E3DA] bg-white py-2 pl-10 pr-4 text-xs text-[#20211F] placeholder:text-[#5F5E57]/70 focus:border-[#737A66] focus:outline-none"
            />
          </div>

          <select
            id="history-shape-filter"
            aria-label="Filter history by confirmed face shape"
            value={faceShapeFilter}
            onChange={(e) => {
              setPage(1);
              setFaceShapeFilter(e.target.value);
            }}
            className="rounded-full border border-[#E7E3DA] bg-white px-3.5 py-2 text-xs text-[#20211F] focus:border-[#737A66] focus:outline-none"
          >
            <option value="all">All Shapes</option>
            <option value="oval">Oval</option>
            <option value="round">Round</option>
            <option value="square">Square</option>
            <option value="oblong">Oblong</option>
            <option value="heart">Heart</option>
            <option value="diamond">Diamond</option>
          </select>

          <select
            id="history-status-filter"
            aria-label="Filter history by session status"
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            className="rounded-full border border-[#E7E3DA] bg-white px-3.5 py-2 text-xs text-[#20211F] focus:border-[#737A66] focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="recommended">Recommended</option>
            <option value="confirmed">Confirmed</option>
            <option value="hair_analyzed">Hair Profiled</option>
            <option value="face_analyzed">Face Analyzed</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex min-h-[35vh] items-center justify-center gap-2 text-sm text-[#5F5E57]">
          <Loader2 className="h-5 w-5 animate-spin text-[#737A66]" aria-hidden="true" />
          Loading analysis history...
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
          {error}
        </div>
      ) : sessions.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#E7E3DA] bg-white p-10 text-center">
          <History className="mx-auto h-8 w-8 text-[#5F5E57]" aria-hidden="true" />
          <p className="mt-2 text-sm font-semibold text-[#20211F]">No matching sessions found</p>
          <p className="mt-1 text-xs text-[#5F5E57]">
            Adjust your filters or upload a front-facing photo to create a new styling analysis record.
          </p>
          <Link
            href="/analyze"
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#242521] px-5 py-2.5 text-xs font-semibold text-[#F7F5F0] hover:bg-[#2F312B]"
          >
            <Camera className="h-3.5 w-3.5" aria-hidden="true" />
            Start New Analysis
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {sessions.map((session) => (
            <div
              key={session.id}
              className="rounded-2xl border border-[#E7E3DA] bg-white p-5 shadow-xs"
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-4">
                  {session.sourceImageUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={session.sourceImageUrl}
                      alt="Uploaded session photo"
                      className="h-16 w-16 rounded-xl object-cover ring-1 ring-[#E7E3DA]"
                    />
                  ) : (
                    <div
                      title="Ephemeral session (photo not stored)"
                      className="flex h-16 w-16 items-center justify-center rounded-xl bg-[#F7F5F0] text-[#5F5E57] ring-1 ring-[#E7E3DA]"
                    >
                      <Camera className="h-6 w-6" aria-hidden="true" />
                    </div>
                  )}
                  <div>
                    <p className="text-sm font-semibold text-[#20211F]">
                      {session.topStyleName || "Uploaded Photo Session"}
                    </p>
                    <p className="mt-1 text-xs text-[#5F5E57]">
                      {formatDate(session.createdAt)} ·{" "}
                      <span className="font-medium capitalize text-[#20211F]">
                        {session.status.replace("_", " ")}
                      </span>
                      {session.confirmedFaceShape && (
                        <>
                          {" "}
                          · Shape:{" "}
                          <span className="font-semibold capitalize text-[#737A66]">
                            {session.confirmedFaceShape}
                          </span>
                        </>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/analyze/${session.id}/recommendations`}
                    className="rounded-full bg-[#242521] px-4 py-1.5 text-xs font-semibold text-[#F7F5F0] hover:bg-[#2F312B]"
                  >
                    Open Results
                  </Link>
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedId(expandedId === session.id ? null : session.id)
                    }
                    className="rounded-full border border-[#E7E3DA] bg-[#FCFBF8] px-3.5 py-1.5 text-xs font-semibold text-[#20211F] hover:bg-[#F7F5F0]"
                  >
                    {expandedId === session.id ? "Hide Feedback" : "Rate Accuracy"}
                  </button>
                  <button
                    type="button"
                    disabled={deletingId === session.id}
                    onClick={() => handleDelete(session.id)}
                    aria-label="Delete session and photo"
                    className="inline-flex items-center gap-1 rounded-full border border-red-200 px-3.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    {deletingId === session.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    Delete
                  </button>
                </div>
              </div>

              {expandedId === session.id && (
                <div className="mt-4 border-t border-[#E7E3DA] pt-4">
                  <FeedbackWidget sessionId={session.id} targetType="recommendation" />
                </div>
              )}
            </div>
          ))}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-full border border-[#E7E3DA] bg-white px-4 py-2 text-xs font-semibold text-[#20211F] hover:bg-[#F7F5F0] disabled:opacity-50"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Previous
              </button>
              <span className="text-xs font-medium text-[#5F5E57]">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-full border border-[#E7E3DA] bg-white px-4 py-2 text-xs font-semibold text-[#20211F] hover:bg-[#F7F5F0] disabled:opacity-50"
              >
                Next
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
