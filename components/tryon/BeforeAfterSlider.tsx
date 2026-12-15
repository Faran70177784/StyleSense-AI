"use client";

import { useState } from "react";

export function BeforeAfterSlider({
  beforeUrl,
  afterUrl,
  beforeLabel = "Original",
  afterLabel = "AI Preview",
}: {
  beforeUrl: string;
  afterUrl: string;
  beforeLabel?: string;
  afterLabel?: string;
}) {
  const [position, setPosition] = useState(50);

  return (
    <div className="space-y-2">
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 select-none">
        {/* After Image (Full Background) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={afterUrl}
          alt={afterLabel}
          className="absolute inset-0 h-full w-full object-cover"
        />

        {/* Before Image (Clipped to Slider Position) */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={beforeUrl}
            alt={beforeLabel}
            className="h-full w-full object-cover"
          />
        </div>

        {/* Vertical Divider */}
        <div
          className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-md"
          style={{ left: `${position}%` }}
        >
          <div className="absolute top-1/2 -left-3.5 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[11px] font-bold text-slate-900 shadow-md">
            ↔
          </div>
        </div>

        <span className="absolute top-3 left-3 rounded-full bg-slate-900/75 px-2.5 py-0.5 text-[11px] font-semibold text-white">
          {beforeLabel}
        </span>
        <span className="absolute top-3 right-3 rounded-full bg-teal-600/90 px-2.5 py-0.5 text-[11px] font-semibold text-white">
          {afterLabel}
        </span>
      </div>

      <label className="flex items-center gap-3 text-xs font-medium text-slate-600">
        <span>Before</span>
        <input
          type="range"
          min={0}
          max={100}
          value={position}
          onChange={(e) => setPosition(Number(e.target.value))}
          aria-label="Before and after comparison slider"
          className="h-2 flex-1 cursor-pointer accent-teal-600"
        />
        <span>After</span>
      </label>
    </div>
  );
}
