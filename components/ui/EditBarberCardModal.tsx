"use client";

import { useEffect, useState } from "react";
import { Loader2, Scissors, X } from "lucide-react";

import type { IBarberExecutionBlueprint } from "@/models/BarberCard";

export interface EditableBarberCard {
  _id: string;
  title?: string;
  hairstyleName: string;
  beardStyleName?: string;
  faceShapeEstimate?: string;
  hairCharacteristics?: string;
  maintenanceLevel?: string;
  topStyle: string;
  topLength: string;
  sideStyle: string;
  fadeType: string;
  backStyle: string;
  beardDetails?: string;
  stylingInstructions: string;
  barberNotes?: string;
  hairColorTone?: string;
  barberBlueprint?: IBarberExecutionBlueprint;
  referenceImageUrl?: string;
  tryOnJobId?: string;
  tryOnPreviewUrl?: string;
  shareToken?: string;
  isPublicShared?: boolean;
  createdAt: string;
}

export function EditBarberCardModal({
  card,
  onClose,
  onSaved,
}: {
  card: EditableBarberCard | null;
  onClose: () => void;
  onSaved: (updated: EditableBarberCard) => void;
}) {
  const [title, setTitle] = useState("");
  const [topStyle, setTopStyle] = useState("");
  const [topLength, setTopLength] = useState("");
  const [sideStyle, setSideStyle] = useState("");
  const [fadeType, setFadeType] = useState("");
  const [backStyle, setBackStyle] = useState("");
  const [beardDetails, setBeardDetails] = useState("");
  const [stylingInstructions, setStylingInstructions] = useState("");
  const [barberNotes, setBarberNotes] = useState("");
  const [hairColorTone, setHairColorTone] = useState("");
  const [readThisToBarber, setReadThisToBarber] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!card) return;
    setTitle(card.title || card.hairstyleName);
    setTopStyle(card.topStyle);
    setTopLength(card.topLength);
    setSideStyle(card.sideStyle);
    setFadeType(card.fadeType);
    setBackStyle(card.backStyle);
    setBeardDetails(card.beardDetails || "");
    setStylingInstructions(card.stylingInstructions);
    setBarberNotes(card.barberNotes || "");
    setHairColorTone(card.hairColorTone || "");
    setReadThisToBarber(card.barberBlueprint?.readThisToBarber || "");
    setError("");
  }, [card]);

  if (!card) return null;

  async function handleSubmit(e: React.FormEvent) {
    if (!card) return;
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch(`/api/barber-cards/${encodeURIComponent(card._id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          topStyle,
          topLength,
          sideStyle,
          fadeType,
          backStyle,
          beardDetails,
          stylingInstructions,
          barberNotes,
          hairColorTone: hairColorTone.trim() || undefined,
          barberBlueprint: readThisToBarber.trim()
            ? {
                clipperGuardProgression:
                  card.barberBlueprint?.clipperGuardProgression ||
                  `${fadeType} around temples and sides`,
                topScissorTechnique:
                  card.barberBlueprint?.topScissorTechnique ||
                  `${topLength} with ${topStyle}`,
                hairlineAndNape:
                  card.barberBlueprint?.hairlineAndNape ||
                  `${sideStyle}; ${backStyle}`,
                beardAndMustacheTrim:
                  card.barberBlueprint?.beardAndMustacheTrim ||
                  beardDetails ||
                  "Clean jawline and tapered sideburns",
                readThisToBarber: readThisToBarber.trim(),
              }
            : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to update Barber Reference Card.");
      }
      onSaved(data.card);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Edit Barber Reference Card ${card.hairstyleName}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#242521]/75 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[#E7E3DA] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#242521] bg-[#242521] px-6 py-4 text-[#F7F5F0]">
          <div className="flex items-center gap-2">
            <Scissors className="h-4 w-4 text-[#B69A70]" aria-hidden="true" />
            <span className="text-xs font-semibold uppercase tracking-wider text-[#B69A70]">
              Customize Barber Reference Card
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit dialog"
            className="rounded-full p-1.5 text-[#F7F5F0]/75 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6 text-xs">
          <div>
            <label htmlFor="edit-card-title" className="block font-semibold text-[#20211F]">
              Card Title
            </label>
            <input
              id="edit-card-title"
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3.5 py-2 text-sm text-[#20211F] focus:border-[#737A66] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="edit-card-top" className="block font-semibold text-[#20211F]">
                Top Style
              </label>
              <input
                id="edit-card-top"
                type="text"
                required
                minLength={2}
                value={topStyle}
                onChange={(e) => setTopStyle(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-sm text-[#20211F] focus:border-[#737A66] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="edit-card-length" className="block font-semibold text-[#20211F]">
                Top Length / Guard
              </label>
              <input
                id="edit-card-length"
                type="text"
                required
                value={topLength}
                onChange={(e) => setTopLength(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-sm text-[#20211F] focus:border-[#737A66] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="edit-card-sides" className="block font-semibold text-[#20211F]">
                Sides &amp; Contour
              </label>
              <input
                id="edit-card-sides"
                type="text"
                required
                minLength={2}
                value={sideStyle}
                onChange={(e) => setSideStyle(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-sm text-[#20211F] focus:border-[#737A66] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="edit-card-fade" className="block font-semibold text-[#20211F]">
                Fade / Taper
              </label>
              <input
                id="edit-card-fade"
                type="text"
                required
                value={fadeType}
                onChange={(e) => setFadeType(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-sm text-[#20211F] focus:border-[#737A66] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="edit-card-back" className="block font-semibold text-[#20211F]">
              Back &amp; Neckline
            </label>
            <input
              id="edit-card-back"
              type="text"
              required
              minLength={2}
              value={backStyle}
              onChange={(e) => setBackStyle(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-sm text-[#20211F] focus:border-[#737A66] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="edit-card-beard" className="block font-semibold text-[#20211F]">
              Beard Alignment (optional)
            </label>
            <input
              id="edit-card-beard"
              type="text"
              value={beardDetails}
              onChange={(e) => setBeardDetails(e.target.value)}
              placeholder="e.g., Tapered #1.5 cheek blend"
              className="mt-1 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-sm text-[#20211F] focus:border-[#737A66] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="edit-card-styling" className="block font-semibold text-[#20211F]">
              Styling Instructions
            </label>
            <textarea
              id="edit-card-styling"
              rows={2}
              required
              minLength={5}
              value={stylingInstructions}
              onChange={(e) => setStylingInstructions(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-sm text-[#20211F] focus:border-[#737A66] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="edit-card-tone" className="block font-semibold text-[#20211F]">
              Hair Color Tone (optional)
            </label>
            <input
              id="edit-card-tone"
              type="text"
              maxLength={140}
              value={hairColorTone}
              onChange={(e) => setHairColorTone(e.target.value)}
              placeholder="e.g., Rich Espresso or Natural Dark Brown"
              className="mt-1 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-sm text-[#20211F] focus:border-[#737A66] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="edit-card-script" className="block font-semibold text-[#20211F]">
              &ldquo;Read This to Your Barber&rdquo; Script (optional)
            </label>
            <textarea
              id="edit-card-script"
              rows={2}
              maxLength={600}
              value={readThisToBarber}
              onChange={(e) => setReadThisToBarber(e.target.value)}
              placeholder="2-sentence chairside barber script..."
              className="mt-1 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-sm text-[#20211F] focus:border-[#737A66] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="edit-card-notes" className="block font-semibold text-[#20211F]">
              Personal Barber Notes (optional)
            </label>
            <textarea
              id="edit-card-notes"
              rows={2}
              maxLength={500}
              value={barberNotes}
              onChange={(e) => setBarberNotes(e.target.value)}
              placeholder="e.g., Ask for natural hairline around temples, matte clay finish..."
              className="mt-1 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-sm text-[#20211F] focus:border-[#737A66] focus:bg-white focus:outline-none"
            />
          </div>

          {error && (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-red-700">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-[#E7E3DA] px-4 py-2 font-semibold text-[#20211F] hover:bg-[#F7F5F0]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#242521] px-5 py-2 font-semibold text-[#F7F5F0] hover:bg-[#2F312B] disabled:opacity-60"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
              {saving ? "Saving..." : "Save Updates"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
