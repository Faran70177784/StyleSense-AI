"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { BookmarkPlus, Check, Copy, Printer, Scissors, X } from "lucide-react";
import type { IBarberSpec } from "@/models/Style";

export interface BarberCardStyle {
  name: string;
  category: string;
  referenceImageUrl: string;
  maintenanceLevel: string;
  barberSpec: IBarberSpec;
  confirmedFaceShape?: string | null;
  hairCharacteristics?: string | null;
  sessionId?: string | null;
  hairstyleId?: string | null;
  beardStyleId?: string | null;
  tryOnJobId?: string | null;
  tryOnPreviewUrl?: string | null;
}

export function BarberCardModal({
  style,
  onClose,
}: {
  style: BarberCardStyle | null;
  onClose: () => void;
}) {
  const [mounted, setMounted] = useState(false);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!style) return;
    setSavedNotice(null);
    setCopied(false);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [style, onClose]);

  if (!style || !mounted) return null;

  function formatPlainTextInstructions(s: BarberCardStyle): string {
    const lines = [
      `StyleSense AI — Barber & Salon Reference Card`,
      `Style: ${s.name} (${s.category.replace("_", " ")}, ${s.maintenanceLevel} maintenance)`,
    ];
    if (s.confirmedFaceShape) lines.push(`Face Shape Profile: ${s.confirmedFaceShape}`);
    if (s.hairCharacteristics) lines.push(`Hair Traits: ${s.hairCharacteristics}`);
    lines.push(
      `Top Style: ${s.barberSpec.topStyle}`,
      `Top Length: ${s.barberSpec.topLength}`,
      `Sides: ${s.barberSpec.sideStyle}`,
      `Fade / Taper: ${s.barberSpec.fadeType}`,
      `Back / Neck: ${s.barberSpec.backStyle}`
    );
    if (s.barberSpec.beardDetails) {
      lines.push(`Beard: ${s.barberSpec.beardDetails}`);
    }
    lines.push(`Styling Instructions: ${s.barberSpec.stylingInstructions}`);
    return lines.join("\n");
  }

  async function handleCopy() {
    if (!style) return;
    try {
      await navigator.clipboard.writeText(formatPlainTextInstructions(style));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  async function handleSaveCard() {
    if (!style) return;
    setSaving(true);
    setSavedNotice(null);
    try {
      const res = await fetch("/api/barber-cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: style.sessionId || undefined,
          hairstyleId: style.hairstyleId || undefined,
          beardStyleId: style.beardStyleId || undefined,
          tryOnJobId: style.tryOnJobId || undefined,
          tryOnPreviewUrl: style.tryOnPreviewUrl || undefined,
          hairstyleName: style.name,
          faceShapeEstimate: style.confirmedFaceShape || undefined,
          hairCharacteristics: style.hairCharacteristics || undefined,
          maintenancePreference: style.maintenanceLevel,
          topStyle: style.barberSpec.topStyle,
          topLength: style.barberSpec.topLength,
          sideStyle: style.barberSpec.sideStyle,
          fadeType: style.barberSpec.fadeType,
          backStyle: style.barberSpec.backStyle,
          beardDetails: style.barberSpec.beardDetails,
          stylingInstructions: style.barberSpec.stylingInstructions,
          referenceImageUrl: style.referenceImageUrl,
        }),
      });
      if (res.ok) {
        setSavedNotice("Saved to your Barber Reference Cards.");
      } else if (res.status === 401) {
        setSavedNotice("Sign in to save Barber Reference Cards.");
      } else {
        const data = await res.json().catch(() => ({}));
        setSavedNotice(data.error || "Could not save card right now.");
      }
    } catch {
      setSavedNotice("Could not save card right now.");
    } finally {
      setSaving(false);
    }
  }

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Barber Reference Card for ${style.name}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="print-barber-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#242521]/75 p-4 backdrop-blur-xs"
    >
      <div className="print-barber-card max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[#E7E3DA] bg-white shadow-2xl">
        {/* Executive Header */}
        <div className="flex items-center justify-between border-b border-[#242521] bg-[#242521] px-6 py-4 text-[#F7F5F0]">
          <div className="flex items-center gap-2.5">
            <Scissors className="h-4 w-4 text-[#B69A70]" aria-hidden="true" />
            <div>
              <span className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-[#B69A70]">
                Barber &amp; Salon Reference Card
              </span>
              <span className="block text-[11px] text-[#F7F5F0]/75">
                StyleSense AI · Consultation Specification
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="print-hide rounded-full p-1.5 text-[#F7F5F0]/75 transition-colors hover:bg-white/10 hover:text-white"
            aria-label="Close reference card"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          {/* Style Header */}
          <div className="flex items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={style.referenceImageUrl}
              alt={style.name}
              className="h-20 w-20 shrink-0 rounded-2xl bg-[#F7F5F0] object-cover ring-1 ring-[#E7E3DA]"
            />
            {style.tryOnPreviewUrl && (
              <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-[#F7F5F0] ring-2 ring-[#B69A70]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={style.tryOnPreviewUrl}
                  alt={`Try-on visualization for ${style.name}`}
                  className="h-full w-full object-cover"
                />
                <span className="absolute inset-x-0 bottom-0 bg-[#242521]/85 px-1 py-0.5 text-center text-[9px] font-semibold uppercase tracking-wide text-[#F7F5F0]">
                  Try-On
                </span>
              </div>
            )}
            <div className="min-w-0">
              <h3 className="font-display text-2xl font-semibold text-[#20211F]">{style.name}</h3>
              <p className="mt-0.5 text-xs font-medium capitalize text-[#5F5E57]">
                {style.category.replace("_", " ")} · {style.maintenanceLevel} maintenance
              </p>
              {(style.confirmedFaceShape || style.hairCharacteristics) && (
                <p className="mt-1 text-[11px] capitalize text-[#5F5E57]">
                  {style.confirmedFaceShape ? `Profile: ${style.confirmedFaceShape}` : ""}
                  {style.confirmedFaceShape && style.hairCharacteristics ? " · " : ""}
                  {style.hairCharacteristics || ""}
                </p>
              )}
            </div>
          </div>

          {/* Two-Column Consultation Specs */}
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              { label: "Top Style", value: style.barberSpec.topStyle },
              { label: "Top Length / Guard", value: style.barberSpec.topLength },
              { label: "Sides & Contour", value: style.barberSpec.sideStyle },
              { label: "Fade / Taper", value: style.barberSpec.fadeType },
              { label: "Back & Neckline", value: style.barberSpec.backStyle },
              ...(style.barberSpec.beardDetails
                ? [{ label: "Beard Alignment", value: style.barberSpec.beardDetails }]
                : []),
            ].map((spec) => (
              <div
                key={spec.label}
                className="rounded-2xl border border-[#E7E3DA] bg-[#FCFBF8] px-4 py-3"
              >
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#5F5E57]">
                  {spec.label}
                </p>
                <p className="mt-1 text-xs font-medium leading-relaxed text-[#20211F]">
                  {spec.value}
                </p>
              </div>
            ))}
          </div>

          {/* Styling & Chair Finish Notes */}
          <div className="rounded-2xl border border-[#E7E3DA] bg-[#F7F5F0]/70 p-4">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#5F5E57]">
              Styling &amp; Finishing Instructions
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#20211F]">
              {style.barberSpec.stylingInstructions}
            </p>
          </div>

          {savedNotice && (
            <p
              role="status"
              className="rounded-xl border border-[#737A66]/30 bg-[#737A66]/10 px-3.5 py-2 text-xs font-medium text-[#20211F]"
            >
              {savedNotice}
            </p>
          )}

          {/* Action Bar */}
          <div className="print-hide flex flex-wrap items-center justify-end gap-2 pt-1 print:hidden">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E3DA] bg-white px-4 py-2 text-xs font-semibold text-[#20211F] transition-colors hover:bg-[#F7F5F0]"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-[#737A66]" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {copied ? "Copied!" : "Copy Specs"}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveCard}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#B69A70] bg-[#B69A70]/15 px-4 py-2 text-xs font-semibold text-[#20211F] transition-colors hover:bg-[#B69A70]/25 disabled:opacity-60"
            >
              <BookmarkPlus className="h-3.5 w-3.5 text-[#737A66]" aria-hidden="true" />
              {saving ? "Saving..." : "Save Card"}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E3DA] bg-white px-4 py-2 text-xs font-semibold text-[#20211F] transition-colors hover:bg-[#F7F5F0]"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              Print / PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-[#242521] px-5 py-2 text-xs font-semibold text-[#F7F5F0] transition-colors hover:bg-[#2F312B]"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
