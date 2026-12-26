"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { BookmarkPlus, Check, Copy, Link2, MessageSquareQuote, Printer, RefreshCw, Scissors, ShieldOff, X } from "lucide-react";
import { QrCodeSvg } from "@/components/ui/QrCodeSvg";
import { buildBarberExecutionBlueprint } from "@/lib/recommender";
import type { IBarberExecutionBlueprint } from "@/models/BarberCard";
import type { IBarberSpec } from "@/models/Style";

export interface BarberCardStyle {
  id?: string | null;
  shareToken?: string | null;
  isPublicShared?: boolean;
  name: string;
  category: string;
  referenceImageUrl: string;
  maintenanceLevel: string;
  barberSpec: IBarberSpec;
  hairColorTone?: string | null;
  barberBlueprint?: IBarberExecutionBlueprint | null;
  confirmedFaceShape?: string | null;
  hairCharacteristics?: string | null;
  sessionId?: string | null;
  hairstyleId?: string | null;
  beardStyleId?: string | null;
  beardStyleName?: string | null;
  mustacheStyleName?: string | null;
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
  const [cardId, setCardId] = useState<string | null>(null);
  const [shareToken, setShareToken] = useState<string | null>(null);
  const [isPublicShared, setIsPublicShared] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!style) return;
    setSavedNotice(null);
    setCopied(false);
    setCopiedLink(false);
    setCardId(style.id ?? null);
    setShareToken(style.shareToken ?? null);
    setIsPublicShared(Boolean(style.isPublicShared && style.shareToken));
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [style, onClose]);

  if (!style || !mounted) return null;

  const resolvedBlueprint: IBarberExecutionBlueprint | null = style
    ? style.barberBlueprint?.readThisToBarber
      ? style.barberBlueprint
      : buildBarberExecutionBlueprint(
          { name: style.name, category: style.category, barberSpec: style.barberSpec },
          { faceShape: style.confirmedFaceShape }
        )
    : null;

  function formatPlainTextInstructions(s: BarberCardStyle): string {
    const lines = [
      `StyleSense AI — Barber & Salon Reference Card`,
      `Style: ${s.name} (${s.category.replace("_", " ")}, ${s.maintenanceLevel} maintenance)`,
    ];
    if (s.confirmedFaceShape) lines.push(`Face Shape Profile: ${s.confirmedFaceShape}`);
    if (s.hairCharacteristics) lines.push(`Hair Traits: ${s.hairCharacteristics}`);
    if (s.hairColorTone) lines.push(`Hair Color Tone: ${s.hairColorTone}`);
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
    if (resolvedBlueprint) {
      lines.push(
        `Clipper Guard Progression: ${resolvedBlueprint.clipperGuardProgression}`,
        `Top Scissor Technique: ${resolvedBlueprint.topScissorTechnique}`,
        `Hairline, Sideburns & Nape: ${resolvedBlueprint.hairlineAndNape}`,
        `Beard & Mustache Trim: ${resolvedBlueprint.beardAndMustacheTrim}`,
        `Read This to Your Barber: ${resolvedBlueprint.readThisToBarber}`
      );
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
          beardStyleName: style.beardStyleName || undefined,
          mustacheStyleName: style.mustacheStyleName || undefined,
          faceShapeEstimate: style.confirmedFaceShape || undefined,
          hairCharacteristics: style.hairCharacteristics || undefined,
          maintenancePreference: style.maintenanceLevel,
          hairColorTone: style.hairColorTone || undefined,
          barberBlueprint: resolvedBlueprint || undefined,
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
        const savedJson = await res.json().catch(() => ({}));
        if (savedJson.id) setCardId(savedJson.id);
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

  async function handleShareAction(action: "enable" | "regenerate" | "revoke") {
    if (!cardId) return;
    setSharing(true);
    setSavedNotice(null);
    try {
      const res = await fetch(`/api/barber-cards/${encodeURIComponent(cardId)}/share`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Unable to update share link.");
      setShareToken(json.shareToken ?? null);
      setIsPublicShared(Boolean(json.isPublicShared && json.shareToken));
      setSavedNotice(
        action === "revoke"
          ? "Public share link revoked."
          : action === "regenerate"
          ? "Generated a fresh share token and invalidated the previous link."
          : "Shareable salon link is now active."
      );
    } catch (err) {
      setSavedNotice(err instanceof Error ? err.message : "Share update failed.");
    } finally {
      setSharing(false);
    }
  }

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://stylesense-ai-redesign.vercel.app";
  const shareUrl = isPublicShared && shareToken ? `${origin}/card/${shareToken}` : null;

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

          {/* Step-by-Step Barber Execution Blueprint + Read This to Your Barber */}
          {resolvedBlueprint && (
            <div className="space-y-3 rounded-2xl border border-[#B69A70]/45 bg-[#FCFBF8] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#7A6136]">
                  Step-by-Step Barber Execution Blueprint
                </p>
                {style.hairColorTone && (
                  <span className="rounded-full bg-[#F7F5F0] px-2.5 py-0.5 text-[10px] font-semibold text-[#20211F] ring-1 ring-[#E7E3DA]">
                    Tone: {style.hairColorTone}
                  </span>
                )}
              </div>

              <div className="grid gap-2.5 text-[11px] sm:grid-cols-2">
                <div className="rounded-xl bg-white p-2.5 ring-1 ring-[#E7E3DA]/80">
                  <span className="block text-[10px] font-semibold uppercase text-[#5F5E57]">
                    Clipper Guard Progression
                  </span>
                  <p className="mt-0.5 leading-relaxed text-[#20211F]">
                    {resolvedBlueprint.clipperGuardProgression}
                  </p>
                </div>
                <div className="rounded-xl bg-white p-2.5 ring-1 ring-[#E7E3DA]/80">
                  <span className="block text-[10px] font-semibold uppercase text-[#5F5E57]">
                    Top Scissor &amp; Texturizing
                  </span>
                  <p className="mt-0.5 leading-relaxed text-[#20211F]">
                    {resolvedBlueprint.topScissorTechnique}
                  </p>
                </div>
                <div className="rounded-xl bg-white p-2.5 ring-1 ring-[#E7E3DA]/80">
                  <span className="block text-[10px] font-semibold uppercase text-[#5F5E57]">
                    Hairline, Sideburns &amp; Nape
                  </span>
                  <p className="mt-0.5 leading-relaxed text-[#20211F]">
                    {resolvedBlueprint.hairlineAndNape}
                  </p>
                </div>
                <div className="rounded-xl bg-white p-2.5 ring-1 ring-[#E7E3DA]/80">
                  <span className="block text-[10px] font-semibold uppercase text-[#5F5E57]">
                    Beard &amp; Mustache Trim
                  </span>
                  <p className="mt-0.5 leading-relaxed text-[#20211F]">
                    {resolvedBlueprint.beardAndMustacheTrim}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-[#242521]/15 bg-[#242521] p-3.5 text-[#F7F5F0]">
                <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#B69A70]">
                  <MessageSquareQuote className="h-3.5 w-3.5" aria-hidden="true" />
                  Read This to Your Barber
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#F7F5F0]">
                  {resolvedBlueprint.readThisToBarber}
                </p>
              </div>
            </div>
          )}

          {/* Shareable Link & QR Code (Read-only consultation link, zero PII) */}
          {cardId && (
            <div className="rounded-2xl border border-[#E7E3DA] bg-[#FCFBF8] p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#5F5E57]">
                    Shareable Salon / Barber Link &amp; QR Code
                  </p>
                  {shareUrl ? (
                    <div className="mt-1.5 space-y-2">
                      <p className="truncate font-mono text-[11px] text-[#20211F]">{shareUrl}</p>
                      <div className="print-hide flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            await navigator.clipboard.writeText(shareUrl).catch(() => {});
                            setCopiedLink(true);
                            setTimeout(() => setCopiedLink(false), 2000);
                          }}
                          className="inline-flex items-center gap-1 rounded-full border border-[#E7E3DA] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#20211F] hover:border-[#B69A70]"
                        >
                          <Link2 className="h-3 w-3 text-[#565C4B]" aria-hidden="true" />
                          {copiedLink ? "Copied Link!" : "Copy Link"}
                        </button>
                        <button
                          type="button"
                          disabled={sharing}
                          onClick={() => handleShareAction("regenerate")}
                          className="inline-flex items-center gap-1 rounded-full border border-[#E7E3DA] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#20211F] hover:border-[#B69A70]"
                        >
                          <RefreshCw className="h-3 w-3" aria-hidden="true" />
                          Regenerate
                        </button>
                        <button
                          type="button"
                          disabled={sharing}
                          onClick={() => handleShareAction("revoke")}
                          className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50"
                        >
                          <ShieldOff className="h-3 w-3" aria-hidden="true" />
                          Revoke
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="print-hide mt-1.5 flex items-center justify-between gap-2">
                      <p className="text-[11px] text-[#5F5E57]">
                        Create a read-only link &amp; scannable QR code (zero personal photos or email).
                      </p>
                      <button
                        type="button"
                        disabled={sharing}
                        onClick={() => handleShareAction("enable")}
                        className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#242521] px-3 py-1.5 text-[11px] font-semibold text-[#F7F5F0] hover:bg-[#2F312B]"
                      >
                        <Link2 className="h-3 w-3 text-[#B69A70]" aria-hidden="true" />
                        {sharing ? "Enabling..." : "Enable Share Link"}
                      </button>
                    </div>
                  )}
                </div>

                {shareUrl && (
                  <div className="shrink-0">
                    <QrCodeSvg value={shareUrl} size={88} />
                  </div>
                )}
              </div>
            </div>
          )}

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
            <Link
              href={`/salons?${new URLSearchParams({
                ...(cardId ? { cardId } : {}),
                category: style.category === "women_hair" ? "womens" : "mens",
              }).toString()}`}
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#737A66]/45 bg-[#737A66]/10 px-4 py-2 text-xs font-semibold text-[#20211F] transition-colors hover:bg-[#737A66]/20"
            >
              Book This Look at a Pakistan Salon →
            </Link>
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
