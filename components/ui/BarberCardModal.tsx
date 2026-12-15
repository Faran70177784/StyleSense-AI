"use client";

import { useState } from "react";
import { X, Scissors, Printer, Copy, Check, BookmarkPlus } from "lucide-react";
import type { IBarberSpec } from "@/models/Style";

export interface BarberCardStyle {
  name: string;
  category: string;
  referenceImageUrl: string;
  maintenanceLevel: string;
  barberSpec: IBarberSpec;
}

export function BarberCardModal({
  style,
  onClose,
}: {
  style: BarberCardStyle | null;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  if (!style) return null;

  function formatPlainTextInstructions(s: BarberCardStyle): string {
    const lines = [
      `StyleSense AI — Barber & Salon Reference Card`,
      `Style: ${s.name} (${s.category.replace("_", " ")}, ${s.maintenanceLevel} maintenance)`,
      `Top Style: ${s.barberSpec.topStyle}`,
      `Top Length: ${s.barberSpec.topLength}`,
      `Sides: ${s.barberSpec.sideStyle}`,
      `Fade / Taper: ${s.barberSpec.fadeType}`,
      `Back / Neck: ${s.barberSpec.backStyle}`,
    ];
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
          hairstyleName: style.name,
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
      } else {
        setSavedNotice("Sign in to save Barber Reference Cards.");
      }
    } catch {
      setSavedNotice("Could not save card right now.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Barber Reference Card for ${style.name}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-5 py-4 text-white">
          <div className="flex items-center gap-2">
            <Scissors className="h-4 w-4 text-teal-400" />
            <span className="text-xs font-semibold tracking-wider uppercase text-teal-300">
              Barber &amp; Salon Reference Card
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-300 hover:bg-slate-800 hover:text-white"
            aria-label="Close reference card"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div className="flex items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={style.referenceImageUrl}
              alt={style.name}
              className="h-20 w-20 rounded-xl object-cover ring-1 ring-slate-200"
            />
            <div>
              <h3 className="text-lg font-bold text-slate-900">{style.name}</h3>
              <p className="text-xs font-medium capitalize text-teal-700">
                {style.category.replace("_", " ")} · {style.maintenanceLevel} maintenance
              </p>
            </div>
          </div>

          <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50 text-sm">
            <div className="grid grid-cols-3 gap-2 px-4 py-2.5">
              <dt className="font-semibold text-slate-700">Top Style</dt>
              <dd className="col-span-2 text-slate-600">{style.barberSpec.topStyle}</dd>
            </div>
            <div className="grid grid-cols-3 gap-2 px-4 py-2.5">
              <dt className="font-semibold text-slate-700">Length</dt>
              <dd className="col-span-2 text-slate-600">{style.barberSpec.topLength}</dd>
            </div>
            <div className="grid grid-cols-3 gap-2 px-4 py-2.5">
              <dt className="font-semibold text-slate-700">Sides</dt>
              <dd className="col-span-2 text-slate-600">{style.barberSpec.sideStyle}</dd>
            </div>
            <div className="grid grid-cols-3 gap-2 px-4 py-2.5">
              <dt className="font-semibold text-slate-700">Fade / Taper</dt>
              <dd className="col-span-2 text-slate-600">{style.barberSpec.fadeType}</dd>
            </div>
            <div className="grid grid-cols-3 gap-2 px-4 py-2.5">
              <dt className="font-semibold text-slate-700">Back / Neck</dt>
              <dd className="col-span-2 text-slate-600">{style.barberSpec.backStyle}</dd>
            </div>
            {style.barberSpec.beardDetails && (
              <div className="grid grid-cols-3 gap-2 px-4 py-2.5">
                <dt className="font-semibold text-slate-700">Beard</dt>
                <dd className="col-span-2 text-slate-600">{style.barberSpec.beardDetails}</dd>
              </div>
            )}
            <div className="grid grid-cols-3 gap-2 px-4 py-2.5">
              <dt className="font-semibold text-slate-700">Styling</dt>
              <dd className="col-span-2 text-slate-600">{style.barberSpec.stylingInstructions}</dd>
            </div>
          </dl>

          {savedNotice && (
            <p className="rounded-lg bg-teal-50 px-3 py-2 text-xs font-medium text-teal-800">
              {savedNotice}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1 print:hidden">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-teal-600" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Copied!" : "Copy Instructions"}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveCard}
              className="inline-flex items-center gap-1.5 rounded-lg border border-teal-700 bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-900 hover:bg-teal-100 disabled:opacity-60"
            >
              <BookmarkPlus className="h-3.5 w-3.5" />
              {saving ? "Saving..." : "Save Card"}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
