"use client";

import { useRef, useState } from "react";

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
  const [aspectRatio, setAspectRatio] = useState<number>(3 / 4);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  function updateFromPointer(clientX: number) {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100));
    setPosition(Math.round(pct));
  }

  return (
    <div className="space-y-3">
      <div
        ref={containerRef}
        style={{ aspectRatio: String(aspectRatio) }}
        onPointerDown={(e) => {
          draggingRef.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateFromPointer(e.clientX);
        }}
        onPointerMove={(e) => {
          if (!draggingRef.current) return;
          updateFromPointer(e.clientX);
        }}
        onPointerUp={() => {
          draggingRef.current = false;
        }}
        onPointerCancel={() => {
          draggingRef.current = false;
        }}
        className="relative w-full max-h-[640px] cursor-ew-resize touch-none overflow-hidden rounded-3xl border border-[#E7E3DA] bg-[#1A1B18] select-none"
      >
        {/* After Image (Full Background) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={afterUrl}
          alt={afterLabel}
          draggable={false}
          className="absolute inset-0 h-full w-full object-contain"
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
            draggable={false}
            onLoad={(e) => {
              const img = e.currentTarget;
              if (img.naturalWidth > 0 && img.naturalHeight > 0) {
                const ratio = img.naturalWidth / img.naturalHeight;
                setAspectRatio(Math.min(1.35, Math.max(0.55, ratio)));
              }
            }}
            className="h-full w-full object-contain"
          />
        </div>

        {/* Vertical Divider & Draggable Handle */}
        <div
          className="pointer-events-none absolute inset-y-0 w-0.5 bg-[#F7F5F0] shadow-md"
          style={{ left: `${position}%` }}
        >
          <div className="absolute -left-4 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-[#E7E3DA] bg-white text-xs font-bold text-[#20211F] shadow-md">
            ↔
          </div>
        </div>

        <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-[#242521]/85 px-3 py-1 text-[11px] font-semibold text-[#F7F5F0]">
          {beforeLabel}
        </span>
        <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-[#B69A70] px-3 py-1 text-[11px] font-semibold text-[#20211F]">
          {afterLabel}
        </span>
      </div>

      <label className="flex items-center gap-3 text-xs font-medium text-[#5F5E57]">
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
        <span>After ({position}%)</span>
      </label>
    </div>
  );
}
