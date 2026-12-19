"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BookmarkPlus,
  CalendarCheck2,
  Check,
  ClipboardList,
  Loader2,
  Send,
  Sparkles,
  Wand2,
} from "lucide-react";
import { BarberCardModal, type BarberCardStyle } from "@/components/ui/BarberCardModal";
import type { IBarberExecutionBlueprint } from "@/models/BarberCard";
import type { IBarberSpec } from "@/models/Style";

const STARTER_CHIPS = [
  "Why does my top style suit my face?",
  "How can I enhance my jawline & features?",
  "Write exact instructions for my barber",
  "Compare my Top 2 looks",
];

export interface AssistantMessageView {
  role: "user" | "assistant";
  content: string;
  recommendedStyleSlugs?: string[];
  actionableSteps?: string[];
  suggestedCardDraft?: {
    title: string;
    hairstyleName: string;
    beardStyleName?: string;
    hairColorTone?: string;
    topStyle: string;
    topLength: string;
    sideStyle: string;
    fadeType: string;
    backStyle: string;
    beardDetails?: string;
    stylingInstructions: string;
    barberNotes?: string;
    barberBlueprint?: IBarberExecutionBlueprint;
  };
  modelUsed?: string;
  source?: string;
}

export interface AssistantThreadView {
  id: string;
  title: string;
  messages: AssistantMessageView[];
  modelUsed: string;
}

export interface ReferencedStyleItem {
  _id?: string;
  slug: string;
  name: string;
  category: string;
  maintenanceLevel: string;
  barberSpec: IBarberSpec;
  barberBlueprint?: IBarberExecutionBlueprint;
}

export function StylistChatPanel({
  thread,
  quota,
  profileSummary,
  referencedStylesMap,
  onThreadUpdated,
  compact = false,
}: {
  thread: AssistantThreadView | null;
  quota: { used: number; limit: number; remaining: number } | null;
  profileSummary?: {
    latestSessionId?: string | null;
    faceShape?: string | null;
    hairTexture?: string;
    maintenanceLevel?: string;
    genderFocus?: string;
  } | null;
  referencedStylesMap: Record<string, ReferencedStyleItem>;
  onThreadUpdated: (
    nextThread: AssistantThreadView,
    nextQuota: { used: number; limit: number; remaining: number },
    newStyles: ReferencedStyleItem[]
  ) => void;
  compact?: boolean;
}) {
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [savedCardMsgIdx, setSavedCardMsgIdx] = useState<Record<number, string>>({});
  const [savedRoutineMsgIdx, setSavedRoutineMsgIdx] = useState<Record<number, string>>({});
  const [modalStyle, setModalStyle] = useState<BarberCardStyle | null>(null);

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setSending(true);
    setError("");
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          threadId: thread?.id || undefined,
          message: trimmed,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Unable to reach AI Stylist.");
      }
      setInput("");
      onThreadUpdated(
        json.thread,
        json.quota,
        Array.isArray(json.referencedStyles) ? json.referencedStyles : []
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send message.");
    } finally {
      setSending(false);
    }
  }

  async function saveSuggestedCard(msg: AssistantMessageView, idx: number) {
    if (!msg.suggestedCardDraft) return;
    setSavedCardMsgIdx((prev) => ({ ...prev, [idx]: "saving" }));
    try {
      const res = await fetch("/api/barber-cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...msg.suggestedCardDraft,
          faceShapeEstimate: profileSummary?.faceShape || undefined,
          sessionId: profileSummary?.latestSessionId || undefined,
        }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error || "Could not save card.");
      }
      setSavedCardMsgIdx((prev) => ({ ...prev, [idx]: "saved" }));
    } catch {
      setSavedCardMsgIdx((prev) => ({ ...prev, [idx]: "error" }));
    }
  }

  async function addStepsToRoutine(msg: AssistantMessageView, idx: number) {
    const steps = msg.actionableSteps ?? [];
    if (steps.length === 0) return;
    setSavedRoutineMsgIdx((prev) => ({ ...prev, [idx]: "saving" }));
    try {
      const res = await fetch("/api/routine", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "seed_routine",
          steps: steps.slice(0, 6).map((title) => ({
            title: title.slice(0, 140),
            frequency: "daily",
          })),
        }),
      });
      if (!res.ok) throw new Error("Could not update routine.");
      setSavedRoutineMsgIdx((prev) => ({ ...prev, [idx]: "saved" }));
    } catch {
      setSavedRoutineMsgIdx((prev) => ({ ...prev, [idx]: "error" }));
    }
  }

  const messages = thread?.messages ?? [];

  return (
    <div className="flex h-full flex-col">
      {/* Profile Grounding Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7E3DA] bg-[#FCFBF8] px-4 py-2.5 text-[11px]">
        <div className="flex flex-wrap items-center gap-1.5 text-[#5F5E57]">
          <span className="font-semibold text-[#20211F]">Grounded on:</span>
          <span>
            {profileSummary?.faceShape
              ? `${profileSummary.faceShape} face`
              : "Profile preferences"}
          </span>
          {profileSummary?.hairTexture && profileSummary.hairTexture !== "unknown" && (
            <span>· {profileSummary.hairTexture} hair</span>
          )}
          <span>· {profileSummary?.maintenanceLevel || "medium"} upkeep</span>
        </div>
        {quota && (
          <span className="font-semibold text-[#565C4B]">
            {quota.remaining}/{quota.limit} msgs left today
          </span>
        )}
      </div>

      {/* Messages Viewport */}
      <div
        className={`flex-1 space-y-4 overflow-y-auto p-4 ${
          compact ? "max-h-[calc(100vh-230px)]" : "min-h-[380px] max-h-[540px]"
        }`}
      >
        {messages.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#E7E3DA] bg-[#FCFBF8] p-6 text-center">
            <Sparkles className="mx-auto h-7 w-7 text-[#B69A70]" aria-hidden="true" />
            <p className="font-display mt-2 text-lg font-semibold text-[#20211F]">
              Ask Your Personal Stylist
            </p>
            <p className="mt-1 text-xs text-[#5F5E57]">
              Grounded on your analyzed facial proportions, hair profile, saved Barber Cards, and curated style catalogue.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {STARTER_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  disabled={sending}
                  onClick={() => sendMessage(chip)}
                  className="rounded-full border border-[#E7E3DA] bg-white px-3.5 py-1.5 text-xs font-medium text-[#20211F] transition-colors hover:border-[#B69A70] hover:bg-[#F7F5F0]"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[92%] rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                    msg.role === "user"
                      ? "bg-[#242521] text-[#F7F5F0]"
                      : "border border-[#E7E3DA] bg-white text-[#20211F] shadow-xs"
                  }`}
                >
                  {msg.role === "assistant" && msg.modelUsed && (
                    <div className="mb-1.5 flex items-center justify-between gap-2 text-[10px] text-[#5F5E57]">
                      <span className="font-semibold text-[#565C4B]">
                        {msg.source === "deterministic_fallback"
                          ? "Grounded Stylist Engine"
                          : "AI Stylist Response"}
                      </span>
                      <span className="font-mono">{msg.modelUsed}</span>
                    </div>
                  )}

                  <p className="whitespace-pre-line">{msg.content}</p>

                  {msg.actionableSteps && msg.actionableSteps.length > 0 && (
                    <ul className="mt-3 space-y-1 rounded-xl bg-[#F7F5F0] p-3 text-[11px] text-[#20211F]">
                      {msg.actionableSteps.map((step, sIdx) => (
                        <li key={sIdx} className="flex items-start gap-2">
                          <span className="mt-0.5 font-bold text-[#565C4B]">•</span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {msg.recommendedStyleSlugs && msg.recommendedStyleSlugs.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {msg.recommendedStyleSlugs.map((slug) => {
                        const styleItem = referencedStylesMap[slug];
                        if (!styleItem) {
                          const isBeardSlug = /(beard|stubble|goatee|mustache|balbo|van-dyke)/i.test(slug);
                          return (
                            <Link
                              key={slug}
                              href={`${isBeardSlug ? "/catalogue/beards" : "/catalogue/hairstyles"}?q=${encodeURIComponent(
                                slug.replace(/-/g, " ")
                              )}`}
                              className="inline-flex items-center gap-1 rounded-full border border-[#E7E3DA] bg-[#FCFBF8] px-2.5 py-1 text-[11px] font-semibold text-[#20211F] hover:border-[#B69A70]"
                            >
                              {slug.replace(/-/g, " ")}
                            </Link>
                          );
                        }
                        return (
                          <button
                            key={slug}
                            type="button"
                            onClick={() =>
                              setModalStyle({
                                name: styleItem.name,
                                category: styleItem.category,
                                referenceImageUrl:
                                  styleItem.category === "beard"
                                    ? "/images/placeholders/beard-placeholder.svg"
                                    : styleItem.category === "women_hair"
                                    ? "/images/placeholders/women-hair-placeholder.svg"
                                    : "/images/placeholders/men-hair-placeholder.svg",
                                maintenanceLevel: styleItem.maintenanceLevel,
                                barberSpec: styleItem.barberSpec,
                                barberBlueprint: styleItem.barberBlueprint,
                                confirmedFaceShape: profileSummary?.faceShape,
                                sessionId: profileSummary?.latestSessionId,
                                hairstyleId: styleItem._id,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-full border border-[#B69A70]/60 bg-[#B69A70]/10 px-2.5 py-1 text-[11px] font-semibold text-[#20211F] hover:bg-[#B69A70]/25"
                          >
                            <ClipboardList className="h-3 w-3 text-[#565C4B]" aria-hidden="true" />
                            {styleItem.name}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {msg.role === "assistant" &&
                    (msg.suggestedCardDraft ||
                      (msg.actionableSteps && msg.actionableSteps.length > 0) ||
                      (msg.recommendedStyleSlugs && msg.recommendedStyleSlugs.length > 0)) && (
                      <div className="mt-3 flex flex-wrap gap-2 border-t border-[#E7E3DA] pt-2.5">
                        {msg.suggestedCardDraft && (
                          <button
                            type="button"
                            disabled={savedCardMsgIdx[idx] === "saving" || savedCardMsgIdx[idx] === "saved"}
                            onClick={() => saveSuggestedCard(msg, idx)}
                            className="inline-flex items-center gap-1 rounded-full border border-[#B69A70] bg-[#B69A70]/15 px-3 py-1 text-[11px] font-semibold text-[#20211F] hover:bg-[#B69A70]/25 disabled:opacity-70"
                          >
                            {savedCardMsgIdx[idx] === "saved" ? (
                              <Check className="h-3 w-3 text-[#3E6B52]" aria-hidden="true" />
                            ) : (
                              <BookmarkPlus className="h-3 w-3 text-[#565C4B]" aria-hidden="true" />
                            )}
                            {savedCardMsgIdx[idx] === "saved"
                              ? "Applied to Barber Card"
                              : savedCardMsgIdx[idx] === "saving"
                              ? "Applying Card..."
                              : "Apply to Barber Card"}
                          </button>
                        )}
                        {(() => {
                          const firstSlug = msg.recommendedStyleSlugs?.[0];
                          const matchedRef = firstSlug ? referencedStylesMap[firstSlug] : undefined;
                          const targetHref = profileSummary?.latestSessionId
                            ? `/tryon/${profileSummary.latestSessionId}${
                                matchedRef?._id ? `?styleId=${matchedRef._id}` : ""
                              }`
                            : "/analyze";
                          return (
                            <Link
                              href={targetHref}
                              className="inline-flex items-center gap-1 rounded-full border border-[#737A66]/45 bg-[#737A66]/10 px-3 py-1 text-[11px] font-semibold text-[#20211F] hover:bg-[#737A66]/20"
                            >
                              <Wand2 className="h-3 w-3 text-[#565C4B]" aria-hidden="true" />
                              Preview This Look in Try-On
                            </Link>
                          );
                        })()}
                        {msg.actionableSteps && msg.actionableSteps.length > 0 && (
                          <button
                            type="button"
                            disabled={
                              savedRoutineMsgIdx[idx] === "saving" ||
                              savedRoutineMsgIdx[idx] === "saved"
                            }
                            onClick={() => addStepsToRoutine(msg, idx)}
                            className="inline-flex items-center gap-1 rounded-full border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-1 text-[11px] font-semibold text-[#20211F] hover:border-[#B69A70] disabled:opacity-70"
                          >
                            {savedRoutineMsgIdx[idx] === "saved" ? (
                              <Check className="h-3 w-3 text-[#3E6B52]" aria-hidden="true" />
                            ) : (
                              <CalendarCheck2 className="h-3 w-3 text-[#565C4B]" aria-hidden="true" />
                            )}
                            {savedRoutineMsgIdx[idx] === "saved"
                              ? "Added to Routine"
                              : savedRoutineMsgIdx[idx] === "saving"
                              ? "Adding..."
                              : "Add to Daily Routine"}
                          </button>
                        )}
                      </div>
                    )}
                </div>
              </div>
            ))}

            {/* Quick follow-up chips */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {STARTER_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  disabled={sending}
                  onClick={() => sendMessage(chip)}
                  className="rounded-full border border-[#E7E3DA] bg-white px-2.5 py-1 text-[11px] text-[#5F5E57] hover:border-[#B69A70] hover:text-[#20211F]"
                >
                  {chip}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Input Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="border-t border-[#E7E3DA] bg-white p-3"
      >
        {error && (
          <p role="alert" className="mb-2 rounded-lg bg-red-50 px-3 py-1.5 text-xs text-red-700">
            {error}
          </p>
        )}
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={800}
            placeholder="Ask about cuts, humidity prep, beard lines, or barber guards..."
            aria-label="Message AI Stylist Assistant"
            className="flex-1 rounded-full border border-[#E7E3DA] bg-[#FCFBF8] px-4 py-2.5 text-xs text-[#20211F] placeholder:text-[#5F5E57] focus:border-[#737A66] focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            aria-label="Send message"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#242521] text-[#F7F5F0] transition-colors hover:bg-[#2F312B] disabled:opacity-50"
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#B69A70]" aria-hidden="true" />
            ) : (
              <Send className="h-4 w-4 text-[#B69A70]" aria-hidden="true" />
            )}
          </button>
        </div>
      </form>

      <BarberCardModal style={modalStyle} onClose={() => setModalStyle(null)} />
    </div>
  );
}
