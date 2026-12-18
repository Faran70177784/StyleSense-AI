"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-[#F7F5F0] px-4 text-[#20211F]">
        <div className="max-w-md rounded-3xl border border-[#E7E3DA] bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#B69A70]/15 text-[#8C6A2E]">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-2xl font-semibold text-[#20211F]">StyleSense AI</h1>
          <p className="mt-2 text-xs leading-relaxed text-[#5F5E57]">
            A critical rendering error occurred. Reload to restore your workspace safely.
          </p>
          <button
            type="button"
            onClick={reset}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#242521] px-5 py-2.5 text-xs font-semibold text-[#F7F5F0]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reload Application
          </button>
        </div>
      </body>
    </html>
  );
}
