"use client";

import { Printer } from "lucide-react";

export function PrintSharedCardButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="print-hide inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
    >
      <Printer className="h-3.5 w-3.5" aria-hidden="true" />
      Print / PDF
    </button>
  );
}
