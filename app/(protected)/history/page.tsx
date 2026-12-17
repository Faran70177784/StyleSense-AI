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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function loadHistory(targetPage: number, query: string) {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: String(targetPage), limit: "10" });
      if (query.trim()) params.set("q", query.trim());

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
    loadHistory(page, q);
  }, [page, q]);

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
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#77766F]">
            Session Archive
          </p>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[#20211F]">
            Analysis History
          </h1>
          <p className="mt-1 text-sm text-[#77766F]">
            Revisit past sessions, submit recommendation feedback, or permanently delete stored photos.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#77766F]"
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
            placeholder="Search shape or style..."
            className="w-full rounded-full border border-[#E7E3DA] bg-white py-2.5 pl-10 pr-4 text-sm text-[#20211F] placeholder:text-[#77766F]/60 focus:border-[#737A66] focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex min-h-[35vh] items-center justify-center gap-2 text-sm text-[#77766F]">
          <Loader2 className="h-5 w-5 animate-spin text-[#737A66]" aria-hidden="true" />
          Loading analysis history...
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
          {error}
        </div>
      ) : sessions.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#E7E3DA] bg-white p-10 text-center">
          <History className="mx-auto h-8 w-8 text-[#77766F]" aria-hidden="true" />
          <p className="mt-2 text-sm font-semibold text-[#20211F]">No analysis history found</p>
          <p className="mt-1 text-xs text-[#77766F]">
            Upload your first photograph to create a persistent styling analysis record.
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
                      className="flex h-16 w-16 items-center justify-center rounded-xl bg-[#F7F5F0] text-[#77766F] ring-1 ring-[#E7E3DA]"
                    >
                      <Camera className="h-6 w-6" aria-hidden="true" />
                    </div>
                  )}
                  <div>
                    <p className="text-sm font-semibold text-[#20211F]">
                      {session.topStyleName || "Uploaded Photo Session"}
                    </p>
                    <p className="mt-1 text-xs text-[#77766F]">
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
              <span className="text-xs font-medium text-[#77766F]">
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
