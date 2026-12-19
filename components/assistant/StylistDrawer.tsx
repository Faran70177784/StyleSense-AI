"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { Maximize2, MessageSquareText, X } from "lucide-react";
import {
  StylistChatPanel,
  type AssistantThreadView,
  type ReferencedStyleItem,
} from "@/components/assistant/StylistChatPanel";

export function StylistDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [thread, setThread] = useState<AssistantThreadView | null>(null);
  const [quota, setQuota] = useState<{ used: number; limit: number; remaining: number } | null>(null);
  const [profileSummary, setProfileSummary] = useState<{
    latestSessionId?: string | null;
    faceShape?: string | null;
    hairTexture?: string;
    maintenanceLevel?: string;
    genderFocus?: string;
  } | null>(null);
  const [stylesMap, setStylesMap] = useState<Record<string, ReferencedStyleItem>>({});

  useEffect(() => {
    if (!open) return;
    let active = true;
    fetch("/api/assistant")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!active || !json) return;
        setQuota(json.quota ?? null);
        setProfileSummary(json.profileSummary ?? null);
        if (Array.isArray(json.referencedStyles) && json.referencedStyles.length > 0) {
          setStylesMap((prev) => {
            const next = { ...prev };
            for (const s of json.referencedStyles as ReferencedStyleItem[]) {
              next[s.slug] = s;
            }
            return next;
          });
        }
        if (!thread && Array.isArray(json.threads) && json.threads[0]) {
          setThread(json.threads[0]);
        }
      })
      .catch(() => {});

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      active = false;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose, thread]);

  if (!open || typeof document === "undefined") return null;

  const drawer = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="AI Stylist Assistant Drawer"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex justify-end bg-[#242521]/50 backdrop-blur-xs print-hide"
    >
      <div className="flex h-full w-full max-w-md flex-col border-l border-[#E7E3DA] bg-[#F7F5F0] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E7E3DA] bg-white px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#242521] text-[#B69A70]">
              <MessageSquareText className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-base font-semibold text-[#20211F]">
                AI Stylist Assistant
              </h2>
              <p className="text-[11px] text-[#5F5E57]">Grounded personal consultation</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <Link
              href="/assistant"
              onClick={onClose}
              aria-label="Open full assistant workspace"
              className="rounded-full p-1.5 text-[#5F5E57] hover:bg-[#F7F5F0] hover:text-[#20211F]"
            >
              <Maximize2 className="h-4 w-4" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close AI Stylist drawer"
              className="rounded-full p-1.5 text-[#5F5E57] hover:bg-[#F7F5F0] hover:text-[#20211F]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-hidden">
          <StylistChatPanel
            compact
            thread={thread}
            quota={quota}
            profileSummary={profileSummary}
            referencedStylesMap={stylesMap}
            onThreadUpdated={(nextThread, nextQuota, newStyles) => {
              setThread(nextThread);
              setQuota(nextQuota);
              if (newStyles.length > 0) {
                setStylesMap((prev) => {
                  const next = { ...prev };
                  for (const s of newStyles) next[s.slug] = s;
                  return next;
                });
              }
            }}
          />
        </div>
      </div>
    </div>
  );

  return createPortal(drawer, document.body);
}
