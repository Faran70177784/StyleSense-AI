"use client";

import Link from "next/link";
import { Check } from "lucide-react";

interface AnalysisStepperProps {
  currentStep: 1 | 2 | 3 | 4;
  sessionId?: string;
}

const STEPS = [
  { step: 1, title: "Photo & Consent", sub: "Upload or capture" },
  { step: 2, title: "Profile Review", sub: "Face & hair check" },
  { step: 3, title: "Recommendations", sub: "Weighted matches" },
  { step: 4, title: "Colour Try-On", sub: "Preview & Barber Card" },
] as const;

export function AnalysisStepper({ currentStep, sessionId }: AnalysisStepperProps) {
  function hrefFor(stepNum: number): string | null {
    if (stepNum === 1) return "/analyze";
    if (!sessionId) return null;
    if (stepNum === 2) return `/analyze/${sessionId}`;
    if (stepNum === 3) return `/analyze/${sessionId}/recommendations`;
    if (stepNum === 4) return `/tryon/${sessionId}`;
    return null;
  }

  return (
    <nav aria-label="Style analysis progress" className="rounded-2xl border border-[#E7E3DA] bg-white px-4 py-3.5 shadow-xs sm:px-6">
      <ol className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {STEPS.map((s) => {
          const isDone = s.step < currentStep;
          const isCurrent = s.step === currentStep;
          const href = hrefFor(s.step);

          const badge = (
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors ${
                isDone
                  ? "bg-[#737A66] text-white"
                  : isCurrent
                    ? "bg-[#242521] text-[#B69A70] ring-2 ring-[#B69A70]/35"
                    : "border border-[#E7E3DA] bg-[#F7F5F0] text-[#5F5E57]"
              }`}
            >
              {isDone ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : s.step}
            </span>
          );

          const label = (
            <span className="min-w-0">
              <span
                className={`block truncate text-xs font-semibold ${
                  isCurrent ? "text-[#20211F]" : isDone ? "text-[#737A66]" : "text-[#5F5E57]"
                }`}
              >
                {s.title}
              </span>
              <span className="block truncate text-[11px] text-[#5F5E57]">{s.sub}</span>
            </span>
          );

          return (
            <li key={s.step} className="min-w-0">
              {href && !isCurrent ? (
                <Link
                  href={href}
                  className="flex items-center gap-2.5 rounded-xl p-1 transition-colors hover:bg-[#F7F5F0]/70"
                >
                  {badge}
                  {label}
                </Link>
              ) : (
                <div
                  aria-current={isCurrent ? "step" : undefined}
                  className="flex items-center gap-2.5 rounded-xl p-1"
                >
                  {badge}
                  {label}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
