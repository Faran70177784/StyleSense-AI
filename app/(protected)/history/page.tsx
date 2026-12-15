"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  History,
  Trash2,
  Loader2,
  Camera,
  ChevronLeft,
  ChevronRight,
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
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Analysis History</h1>
          <p className="mt-1 text-sm text-slate-600">
            Review past sessions, submit accuracy feedback, or permanently delete uploaded photos.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={q}
            onChange={(e) => {
              setPage(1);
              setQ(e.target.value);
            }}
            placeholder="Search shape or style..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex min-h-[35vh] items-center justify-center gap-2 text-sm text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-teal-600" />
          Loading analysis history...
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
          {error}
        </div>
      ) : sessions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <History className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-2 text-sm font-semibold text-slate-800">No analysis history found</p>
          <p className="mt-1 text-xs text-slate-500">
            Upload your first photograph to create a persistent styling analysis record.
          </p>
          <Link
            href="/analyze"
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Camera className="h-3.5 w-3.5" />
            Upload Photo
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {sessions.map((session) => (
            <div
              key={session.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-4">
                  {session.sourceImageUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={session.sourceImageUrl}
                      alt="Uploaded session photo"
                      className="h-16 w-16 rounded-xl object-cover ring-1 ring-slate-200"
                    />
                  ) : (
                    <div
                      title="Ephemeral session (photo not stored)"
                      className="flex h-16 w-16 items-center justify-center rounded-xl bg-slate-100 text-slate-500 ring-1 ring-slate-200"
                    >
                      <Camera className="h-6 w-6" />
                    </div>
                  )}
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {session.topStyleName || "Uploaded Photo Session"}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {formatDate(session.createdAt)} · Status:{" "}
                      <span className="font-medium capitalize text-slate-700">
                        {session.status.replace("_", " ")}
                      </span>
                      {session.confirmedFaceShape && (
                        <>
                          {" "}
                          · Shape:{" "}
                          <span className="font-medium capitalize text-teal-700">
                            {session.confirmedFaceShape}
                          </span>
                        </>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedId(expandedId === session.id ? null : session.id)
                    }
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    {expandedId === session.id ? "Hide Feedback" : "Rate Accuracy"}
                  </button>
                  <button
                    type="button"
                    disabled={deletingId === session.id}
                    onClick={() => handleDelete(session.id)}
                    aria-label="Delete session and photo"
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    {deletingId === session.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                    Delete
                  </button>
                </div>
              </div>

              {expandedId === session.id && (
                <div className="mt-4 border-t border-slate-100 pt-4">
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
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>
              <span className="text-xs font-medium text-slate-500">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
