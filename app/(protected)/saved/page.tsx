"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, ClipboardList, Loader2, Scissors, Trash2 } from "lucide-react";
import { BarberCardModal, type BarberCardStyle } from "@/components/ui/BarberCardModal";
import { formatDate } from "@/lib/utils";
import type { IBarberSpec } from "@/models/Style";

interface SavedItem {
  id: string;
  notes: string;
  createdAt: string;
  style: {
    _id: string;
    name: string;
    category: "men_hair" | "women_hair" | "beard";
    description: string;
    referenceImageUrl: string;
    maintenanceLevel: string;
    barberSpec: IBarberSpec;
  };
}

export default function SavedStylesPage() {
  const [items, setItems] = useState<SavedItem[]>([]);
  const [tab, setTab] = useState<"all" | "hair" | "beard">("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeCard, setActiveCard] = useState<BarberCardStyle | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/saved");
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not load saved styles.");
        setItems(data.savedStyles || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load saved styles.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function handleRemove(id: string) {
    const res = await fetch(`/api/saved?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      setItems((prev) => prev.filter((item) => item.id !== id));
    }
  }

  const visible = items.filter((item) => {
    if (tab === "hair") return item.style.category !== "beard";
    if (tab === "beard") return item.style.category === "beard";
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#77766F]">
            Personal Shortlist
          </p>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[#20211F]">Saved Styles</h1>
          <p className="mt-1 text-sm text-[#77766F]">
            Your bookmarked hairstyles, beard styles, and instant-access Barber Reference Cards.
          </p>
        </div>

        <div className="inline-flex gap-1 rounded-full border border-[#E7E3DA] bg-white p-1">
          {(
            [
              { key: "all", label: `All (${items.length})` },
              {
                key: "hair",
                label: `Hairstyles (${items.filter((i) => i.style.category !== "beard").length})`,
              },
              {
                key: "beard",
                label: `Beards (${items.filter((i) => i.style.category === "beard").length})`,
              },
            ] as const
          ).map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                tab === t.key
                  ? "bg-[#242521] text-[#F7F5F0]"
                  : "text-[#77766F] hover:bg-[#F7F5F0] hover:text-[#20211F]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex min-h-[35vh] items-center justify-center gap-2 text-sm text-[#77766F]">
          <Loader2 className="h-5 w-5 animate-spin text-[#737A66]" aria-hidden="true" />
          Loading saved styles...
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
          {error}
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#E7E3DA] bg-white p-10 text-center">
          <Bookmark className="mx-auto h-8 w-8 text-[#77766F]" aria-hidden="true" />
          <p className="mt-2 text-sm font-semibold text-[#20211F]">No saved styles yet</p>
          <p className="mt-1 text-xs text-[#77766F]">
            Browse the hairstyle and beard catalogues to save your favourite cuts and barber cards.
          </p>
          <Link
            href="/catalogue/hairstyles"
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#242521] px-5 py-2.5 text-xs font-semibold text-[#F7F5F0] hover:bg-[#2F312B]"
          >
            <Scissors className="h-3.5 w-3.5" aria-hidden="true" />
            Explore Catalogue
          </Link>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((item) => (
            <div
              key={item.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-[#E7E3DA] bg-white shadow-xs transition-colors hover:border-[#B69A70]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.style.referenceImageUrl}
                alt={item.style.name}
                className="h-44 w-full bg-[#F7F5F0] object-cover"
              />
              <div className="flex flex-1 flex-col p-5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#737A66]">
                  {item.style.category.replace("_", " ")} · Saved {formatDate(item.createdAt)}
                </p>
                <h2 className="font-display mt-1 text-xl font-semibold text-[#20211F]">
                  {item.style.name}
                </h2>
                <p className="mt-1.5 flex-1 text-xs leading-relaxed text-[#77766F]">
                  {item.style.description}
                </p>

                <div className="mt-4 flex items-center gap-2 border-t border-[#E7E3DA] pt-3.5">
                  <button
                    type="button"
                    onClick={() => setActiveCard(item.style)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#242521] px-4 py-2 text-xs font-semibold text-[#F7F5F0] hover:bg-[#2F312B]"
                  >
                    <ClipboardList className="h-3.5 w-3.5 text-[#B69A70]" aria-hidden="true" />
                    Barber Card
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemove(item.id)}
                    aria-label={`Remove ${item.style.name}`}
                    className="inline-flex items-center justify-center rounded-full border border-red-200 p-2 text-red-600 transition-colors hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <BarberCardModal style={activeCard} onClose={() => setActiveCard(null)} />
    </div>
  );
}
