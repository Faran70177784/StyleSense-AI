"use client";

import { useState } from "react";

export function BeforeAfterSlider({
  beforeUrl,
  afterUrl,
  beforeLabel = "Original",
  afterLabel = "Preview",
}: {
  beforeUrl: string;
  afterUrl: string;
  beforeLabel?: string;
  afterLabel?: string;
}) {
  const [position, setPosition] = useState(50);

  return (
    <div className="space-y-3">
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-3xl border border-[#E7E3DA] bg-[#242521] select-none">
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
          className="pointer-events-none absolute inset-y-0 w-0.5 bg-[#F7F5F0] shadow-md"
          style={{ left: `${position}%` }}
        >
          <div className="absolute -left-3.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-[#E7E3DA] bg-white text-[11px] font-bold text-[#20211F] shadow-md">
            ↔
          </div>
        </div>

        <span className="absolute left-3 top-3 rounded-full bg-[#242521]/85 px-3 py-1 text-[11px] font-semibold text-[#F7F5F0]">
          {beforeLabel}
        </span>
        <span className="absolute right-3 top-3 rounded-full bg-[#B69A70] px-3 py-1 text-[11px] font-semibold text-[#20211F]">
          {afterLabel}
        </span>
      </div>

      <label className="flex items-center gap-3 text-xs font-medium text-[#77766F]">
        <span>Before</span>
        <input
          type="range"
          min={0}
          max={100}
          value={position}
          onChange={(e) => setPosition(Number(e.target.value))}
          aria-label="Before and after comparison slider"
          className="h-2 flex-1 cursor-pointer accent-[#242521]"
        />
        <span>After</span>
      </label>
    </div>
  );
}
