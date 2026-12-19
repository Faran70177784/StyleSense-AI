"use client";

import { useEffect, useState } from "react";
import { Loader2, MessageSquareText, Plus, Trash2 } from "lucide-react";
import {
  StylistChatPanel,
  type AssistantThreadView,
  type ReferencedStyleItem,
} from "@/components/assistant/StylistChatPanel";

export default function AssistantPage() {
  const [threads, setThreads] = useState<AssistantThreadView[]>([]);
  const [activeThread, setActiveThread] = useState<AssistantThreadView | null>(null);
  const [quota, setQuota] = useState<{ used: number; limit: number; remaining: number } | null>(null);
  const [profileSummary, setProfileSummary] = useState<{
    latestSessionId?: string | null;
    faceShape?: string | null;
    hairTexture?: string;
    maintenanceLevel?: string;
    genderFocus?: string;
  } | null>(null);
  const [stylesMap, setStylesMap] = useState<Record<string, ReferencedStyleItem>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/assistant");
        const json = await res.json();
        if (res.ok) {
          const loaded = Array.isArray(json.threads) ? json.threads : [];
          setThreads(loaded);
          if (loaded[0]) setActiveThread(loaded[0]);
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
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function handleDeleteThread(threadId: string) {
    const res = await fetch(`/api/assistant?threadId=${encodeURIComponent(threadId)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setThreads((prev) => {
        const remaining = prev.filter((t) => t.id !== threadId);
        if (activeThread?.id === threadId) {
          setActiveThread(remaining[0] ?? null);
        }
        return remaining;
      });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5F5E57]">
            Personal Grooming Consultant
          </p>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[#20211F]">
            AI Stylist Assistant
          </h1>
          <p className="mt-1 text-sm text-[#5F5E57]">
            Get tailored routine steps, chair instructions, and cut comparisons grounded on your saved profile.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveThread(null)}
          className="inline-flex items-center gap-2 rounded-full bg-[#242521] px-4 py-2 text-xs font-semibold text-[#F7F5F0] hover:bg-[#2F312B]"
        >
          <Plus className="h-3.5 w-3.5 text-[#B69A70]" aria-hidden="true" />
          New Consultation Thread
        </button>
      </div>

      {loading ? (
        <div className="flex min-h-[40vh] items-center justify-center gap-2 text-sm text-[#5F5E57]">
          <Loader2 className="h-5 w-5 animate-spin text-[#737A66]" aria-hidden="true" />
          Loading stylist workspace...
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Saved Thread List */}
          <aside className="rounded-2xl border border-[#E7E3DA] bg-white p-4 shadow-xs lg:col-span-4">
            <div className="flex items-center justify-between border-b border-[#E7E3DA] pb-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#5F5E57]">
                Consultation Threads ({threads.length})
              </h2>
            </div>

            {threads.length === 0 ? (
              <p className="mt-4 text-xs text-[#5F5E57]">
                Start a conversation using a prompt chip to create your first saved thread.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {threads.map((t) => (
                  <li
                    key={t.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-xs transition-colors ${
                      activeThread?.id === t.id
                        ? "border-[#B69A70] bg-[#F7F5F0] font-semibold text-[#20211F]"
                        : "border-[#E7E3DA] bg-[#FCFBF8] text-[#5F5E57] hover:border-[#B69A70]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveThread(t)}
                      className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    >
                      <MessageSquareText
                        className="h-3.5 w-3.5 shrink-0 text-[#565C4B]"
                        aria-hidden="true"
                      />
                      <span className="truncate">{t.title}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteThread(t.id)}
                      aria-label={`Delete thread ${t.title}`}
                      className="rounded-lg p-1 text-[#5F5E57] hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </aside>

          {/* Active Chat Panel */}
          <div className="overflow-hidden rounded-2xl border border-[#E7E3DA] bg-white shadow-xs lg:col-span-8">
            <StylistChatPanel
              thread={activeThread}
              quota={quota}
              profileSummary={profileSummary}
              referencedStylesMap={stylesMap}
              onThreadUpdated={(nextThread, nextQuota, newStyles) => {
                setActiveThread(nextThread);
                setQuota(nextQuota);
                setThreads((prev) => {
                  const exists = prev.some((t) => t.id === nextThread.id);
                  return exists
                    ? [nextThread, ...prev.filter((t) => t.id !== nextThread.id)]
                    : [nextThread, ...prev];
                });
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
      )}
    </div>
  );
}
