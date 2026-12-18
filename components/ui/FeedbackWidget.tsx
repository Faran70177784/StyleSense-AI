"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Edit2, ThumbsDown, ThumbsUp } from "lucide-react";

export function FeedbackWidget({
  sessionId,
  targetType = "recommendation",
}: {
  sessionId: string;
  targetType?: "face_analysis" | "hair_analysis" | "recommendation" | "tryon";
}) {
  const [wasAccurate, setWasAccurate] = useState<boolean | null>(null);
  const [comment, setComment] = useState("");
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadExisting() {
      try {
        const res = await fetch(
          `/api/analysis/${encodeURIComponent(sessionId)}/feedback?targetType=${encodeURIComponent(targetType)}`
        );
        if (!res.ok) return;
        const data = await res.json();
        if (active && data.feedback) {
          setWasAccurate(Boolean(data.feedback.wasAccurate));
          setComment(data.feedback.comment ?? "");
          setSubmitted(true);
        }
      } catch {
        // Non-blocking initial load
      } finally {
        if (active) setLoadingInitial(false);
      }
    }
    loadExisting();
    return () => {
      active = false;
    };
  }, [sessionId, targetType]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (wasAccurate === null) return;
    setSubmitting(true);
    setError("");

    try {
      const res = await fetch(`/api/analysis/${encodeURIComponent(sessionId)}/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetType, wasAccurate, comment }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit feedback.");
      } else {
        setSubmitted(true);
        setEditing(false);
      }
    } catch {
      setError("Network error while saving feedback.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loadingInitial) {
    return (
      <div className="h-24 animate-pulse rounded-2xl border border-[#E7E3DA] bg-white p-5" />
    );
  }

  if (submitted && !editing) {
    return (
      <div
        role="status"
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#737A66]/30 bg-[#737A66]/10 px-5 py-3.5 text-sm text-[#20211F]"
      >
        <div className="flex items-start gap-2.5">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#737A66]" aria-hidden="true" />
          <div>
            <p className="font-semibold">
              Feedback saved:{" "}
              <span>{wasAccurate ? "Accurate / Helpful" : "Needs adjustment"}</span>
            </p>
            {comment && <p className="mt-0.5 text-xs text-[#5F5E57]">&ldquo;{comment}&rdquo;</p>}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="inline-flex items-center gap-1 rounded-full border border-[#E7E3DA] bg-white px-3 py-1 text-xs font-semibold text-[#20211F] hover:border-[#B69A70]"
        >
          <Edit2 className="h-3 w-3" aria-hidden="true" />
          Update
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-[#E7E3DA] bg-white p-5 shadow-xs"
    >
      <p className="text-sm font-semibold text-[#20211F]">Was this analysis accurate?</p>
      <p className="mt-0.5 text-xs text-[#5F5E57]">
        Your feedback persists to your session record and feeds accuracy analytics on your dashboard.
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setWasAccurate(true)}
          aria-pressed={wasAccurate === true}
          className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors ${
            wasAccurate === true
              ? "border-[#242521] bg-[#242521] text-[#F7F5F0]"
              : "border-[#E7E3DA] bg-[#FCFBF8] text-[#20211F] hover:bg-[#F7F5F0]"
          }`}
        >
          <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
          Yes, Accurate
        </button>
        <button
          type="button"
          onClick={() => setWasAccurate(false)}
          aria-pressed={wasAccurate === false}
          className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors ${
            wasAccurate === false
              ? "border-[#B69A70] bg-[#B69A70]/15 text-[#20211F]"
              : "border-[#E7E3DA] bg-[#FCFBF8] text-[#20211F] hover:bg-[#F7F5F0]"
          }`}
        >
          <ThumbsDown className="h-3.5 w-3.5" aria-hidden="true" />
          Needs Adjustment
        </button>
      </div>

      {wasAccurate !== null && (
        <div className="mt-3 space-y-2.5">
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={500}
            rows={2}
            placeholder="Optional note (e.g., face shape or hair texture accuracy)..."
            className="w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3.5 py-2 text-sm text-[#20211F] focus:border-[#737A66] focus:bg-white focus:outline-none"
          />
          {error && <p className="text-xs text-red-600">{error}</p>}
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-full bg-[#242521] px-5 py-2 text-xs font-semibold text-[#F7F5F0] hover:bg-[#2F312B] disabled:opacity-50"
            >
              {submitting ? "Saving..." : "Submit Feedback"}
            </button>
            {editing && (
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="rounded-full border border-[#E7E3DA] px-4 py-2 text-xs font-semibold text-[#20211F] hover:bg-[#F7F5F0]"
              >
                Cancel
              </button>
            )}
          </div>
        </div>
      )}
    </form>
  );
}
