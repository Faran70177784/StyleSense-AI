"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application boundary error:", error?.digest || error?.message);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-[#F7F5F0] px-4 py-16 text-[#20211F]">
      <div className="max-w-md rounded-3xl border border-[#E7E3DA] bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#B69A70]/15 text-[#8C6A2E]">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="font-display mt-4 text-2xl font-semibold text-[#20211F]">
          Something unexpected occurred
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-[#5F5E57]">
          We couldn&apos;t complete that view right now. Your saved records and sessions remain safe.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-2 rounded-full bg-[#242521] px-5 py-2.5 text-xs font-semibold text-[#F7F5F0] hover:bg-[#2F312B]"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#B69A70]" aria-hidden="true" />
            Try Again
          </button>
          <Link
            href="/dashboard"
            className="inline-flex items-center rounded-full border border-[#E7E3DA] bg-[#FCFBF8] px-5 py-2.5 text-xs font-semibold text-[#20211F] hover:border-[#B69A70]"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
