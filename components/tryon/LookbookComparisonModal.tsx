"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { ClipboardList, Download, Sparkles, X } from "lucide-react";
import { BeforeAfterSlider } from "@/components/tryon/BeforeAfterSlider";
import type { IBarberSpec } from "@/models/Style";

export interface LookbookPreviewItem {
  id: string;
  analysisId: string;
  hairstyleId: string;
  hairstyleName: string;
  beardId: string | null;
  beardName: string;
  customNotes: string;
  provider: string;
  modelUsed: string;
  isLiveGenerative: boolean;
  prompt: string;
  previewUrl: string;
  baseImageUrl: string | null;
  confirmedFaceShape: string | null;
  barberSpec: IBarberSpec | null;
  referenceImageUrl: string;
  maintenanceLevel: string;
  createdAt: string;
}

export function LookbookComparisonModal({
  item,
  onClose,
  onOpenBarberCard,
}: {
  item: LookbookPreviewItem | null;
  onClose: () => void;
  onOpenBarberCard: (item: LookbookPreviewItem) => void;
}) {
  useEffect(() => {
    if (!item) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [item, onClose]);

  if (!item || typeof document === "undefined") return null;

  const modal = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Try-on comparison for ${item.hairstyleName}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#242521]/75 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#E7E3DA] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E7E3DA] px-6 py-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#737A66]" aria-hidden="true" />
            <div>
              <h3 className="font-display text-lg font-semibold text-[#20211F]">
                {item.hairstyleName} + {item.beardName}
              </h3>
              <p className="text-[11px] text-[#5F5E57]">
                {item.isLiveGenerative ? "AI Preview" : "On-Device Preview"} · Model:{" "}
                <span className="font-mono">{item.modelUsed}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close comparison"
            className="rounded-full p-1.5 text-[#5F5E57] hover:bg-[#F7F5F0] hover:text-[#20211F]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 p-6">
          <BeforeAfterSlider
            beforeUrl={item.baseImageUrl || item.referenceImageUrl}
            afterUrl={item.previewUrl}
            beforeLabel={item.baseImageUrl ? "Original" : "Catalogue Ref"}
            afterLabel={item.isLiveGenerative ? "AI Preview" : "On-Device Preview"}
          />

          {item.prompt && (
            <div className="rounded-2xl border border-[#E7E3DA] bg-[#FCFBF8] p-3.5 text-xs">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#5F5E57]">
                Styling Prompt &amp; Specs
              </p>
              <p className="mt-1 leading-relaxed text-[#20211F]">{item.prompt}</p>
            </div>
          )}

          <p className="text-[11px] text-[#5F5E57]">
            Preview for visualization only; actual results depend on natural hair density, texture, and growth patterns.
          </p>

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#E7E3DA] pt-3">
            <a
              href={item.previewUrl}
              download={`stylesense-lookbook-${item.id}.jpg`}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E3DA] bg-white px-4 py-2 text-xs font-semibold text-[#20211F] hover:bg-[#F7F5F0]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download Preview
            </a>
            {item.barberSpec && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenBarberCard(item);
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#242521] px-4 py-2 text-xs font-semibold text-[#F7F5F0] hover:bg-[#2F312B]"
              >
                <ClipboardList className="h-3.5 w-3.5 text-[#B69A70]" aria-hidden="true" />
                View / Print Barber Card
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}
