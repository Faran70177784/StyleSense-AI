"use client";

import { useState } from "react";
import { CheckCircle2, ThumbsDown, ThumbsUp } from "lucide-react";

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
      <div className="flex items-center gap-2 rounded-2xl border border-[#737A66]/30 bg-[#737A66]/10 px-4 py-3 text-sm font-medium text-[#20211F]">
        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#737A66]" aria-hidden="true" />
        Thank you! Your accuracy feedback has been recorded.
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-[#E7E3DA] bg-white p-5 shadow-xs"
    >
      <p className="text-sm font-semibold text-[#20211F]">Was this analysis helpful &amp; accurate?</p>
      <p className="mt-0.5 text-xs text-[#77766F]">
        Your honest feedback helps us evaluate real recommendation quality.
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setWasAccurate(true)}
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
          <button
            type="submit"
            disabled={submitting}
            className="rounded-full bg-[#242521] px-5 py-2 text-xs font-semibold text-[#F7F5F0] hover:bg-[#2F312B] disabled:opacity-50"
          >
            {submitting ? "Saving..." : "Submit Feedback"}
          </button>
        </div>
      )}
    </form>
  );
}
