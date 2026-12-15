"use client";

import { useState } from "react";
import { ThumbsUp, ThumbsDown, CheckCircle2 } from "lucide-react";

export function FeedbackWidget({
  sessionId,
  targetType = "recommendation",
}: {
  sessionId: string;
  targetType?: "face_analysis" | "hair_analysis" | "recommendation" | "tryon";
}) {
  const [wasAccurate, setWasAccurate] = useState<boolean | null>(null);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (wasAccurate === null) return;
    setSubmitting(true);
    setError("");

    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, targetType, wasAccurate, comment }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit feedback.");
      } else {
        setSubmitted(true);
      }
    } catch {
      setError("Network error while saving feedback.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm font-medium text-teal-800">
        <CheckCircle2 className="h-4 w-4 shrink-0" />
        Thank you! Your accuracy feedback has been recorded.
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
    >
      <p className="text-sm font-semibold text-slate-900">Was this analysis accurate?</p>
      <p className="mt-0.5 text-xs text-slate-500">
        Your honest feedback helps us measure real AI quality.
      </p>

      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => setWasAccurate(true)}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
            wasAccurate === true
              ? "border-teal-600 bg-teal-50 text-teal-800"
              : "border-slate-200 text-slate-700 hover:bg-slate-50"
          }`}
        >
          <ThumbsUp className="h-3.5 w-3.5" />
          Yes, Accurate
        </button>
        <button
          type="button"
          onClick={() => setWasAccurate(false)}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
            wasAccurate === false
              ? "border-amber-600 bg-amber-50 text-amber-800"
              : "border-slate-200 text-slate-700 hover:bg-slate-50"
          }`}
        >
          <ThumbsDown className="h-3.5 w-3.5" />
          Needs Improvement
        </button>
      </div>

      {wasAccurate !== null && (
        <div className="mt-3 space-y-2">
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={500}
            rows={2}
            placeholder="Optional note (e.g., face shape or hair texture accuracy)..."
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
          />
          {error && <p className="text-xs text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {submitting ? "Saving..." : "Submit Feedback"}
          </button>
        </div>
      )}
    </form>
  );
}
