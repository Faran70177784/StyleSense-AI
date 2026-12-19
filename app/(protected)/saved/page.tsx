"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, ClipboardList, Download, Edit2, Eye, Loader2, Scissors, Sparkles, Trash2 } from "lucide-react";
import {
  LookbookComparisonModal,
  type LookbookPreviewItem,
} from "@/components/tryon/LookbookComparisonModal";
import { BarberCardModal, type BarberCardStyle } from "@/components/ui/BarberCardModal";
import { EditBarberCardModal, type EditableBarberCard } from "@/components/ui/EditBarberCardModal";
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
  const [cards, setCards] = useState<EditableBarberCard[]>([]);
  const [lookbook, setLookbook] = useState<LookbookPreviewItem[]>([]);
  const [tab, setTab] = useState<"all" | "hair" | "beard">("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeCard, setActiveCard] = useState<BarberCardStyle | null>(null);
  const [editingCard, setEditingCard] = useState<EditableBarberCard | null>(null);
  const [activeLookbook, setActiveLookbook] = useState<LookbookPreviewItem | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const [savedRes, cardsRes, lookbookRes] = await Promise.all([
          fetch("/api/saved"),
          fetch("/api/barber-cards"),
          fetch("/api/tryon/lookbook"),
        ]);
        const savedData = await savedRes.json();
        if (!savedRes.ok) throw new Error(savedData.error || "Could not load saved styles.");
        setItems(savedData.savedStyles || []);
        if (cardsRes.ok) {
          const cardsData = await cardsRes.json();
          setCards(cardsData.cards || []);
        }
        if (lookbookRes.ok) {
          const lookbookData = await lookbookRes.json();
          setLookbook(lookbookData.items || []);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load saved items.");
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

  async function handleDeleteCard(cardId: string) {
    const res = await fetch(`/api/barber-cards/${encodeURIComponent(cardId)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setCards((prev) => prev.filter((c) => c._id !== cardId));
    }
  }

  async function handleDeleteLookbook(tryOnId: string) {
    const res = await fetch(`/api/tryon/${encodeURIComponent(tryOnId)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setLookbook((prev) => prev.filter((l) => l.id !== tryOnId));
    }
  }

  function openLookbookBarberCard(item: LookbookPreviewItem) {
    if (!item.barberSpec) return;
    setActiveCard({
      name: `${item.hairstyleName}${item.beardName && item.beardName !== "Clean-Shaven" ? ` + ${item.beardName}` : ""}`,
      category: "men_hair",
      referenceImageUrl: item.referenceImageUrl,
      maintenanceLevel: item.maintenanceLevel,
      confirmedFaceShape: item.confirmedFaceShape,
      sessionId: item.analysisId,
      hairstyleId: item.hairstyleId,
      beardStyleId: item.beardId,
      tryOnJobId: item.id,
      tryOnPreviewUrl: item.previewUrl,
      barberSpec: item.barberSpec,
    });
  }

  const visible = items.filter((item) => {
    if (tab === "hair") return item.style.category !== "beard";
    if (tab === "beard") return item.style.category === "beard";
    return true;
  });

  return (
    <div className="space-y-10">
      <section className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5F5E57]">
              Personal Shortlist
            </p>
            <h1 className="font-display mt-1 text-3xl font-semibold text-[#20211F]">
              Saved Styles &amp; Barber Cards
            </h1>
            <p className="mt-1 text-sm text-[#5F5E57]">
              Manage your bookmarked cuts and customize chair-ready Barber Reference Cards.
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
                    : "text-[#5F5E57] hover:bg-[#F7F5F0] hover:text-[#20211F]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex min-h-[30vh] items-center justify-center gap-2 text-sm text-[#5F5E57]">
            <Loader2 className="h-5 w-5 animate-spin text-[#737A66]" aria-hidden="true" />
            Loading saved styles and Barber Cards...
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
            {error}
          </div>
        ) : visible.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#E7E3DA] bg-white p-10 text-center">
            <Bookmark className="mx-auto h-8 w-8 text-[#5F5E57]" aria-hidden="true" />
            <p className="mt-2 text-sm font-semibold text-[#20211F]">No saved styles yet</p>
            <p className="mt-1 text-xs text-[#5F5E57]">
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
                  <p className="mt-1.5 flex-1 text-xs leading-relaxed text-[#5F5E57]">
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
      </section>

      {/* Persisted Barber Cards Section with Full CRUD (Edit & Delete) */}
      <section id="barber-cards" className="space-y-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5F5E57]">
            Chair-Ready Consultation Specs
          </p>
          <h2 className="font-display mt-1 text-2xl font-semibold text-[#20211F]">
            Saved Barber Reference Cards ({cards.length})
          </h2>
        </div>

        {cards.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#E7E3DA] bg-white p-8 text-center text-xs text-[#5F5E57]">
            No customized Barber Cards saved yet. Open any Barber Card and click &ldquo;Save Card&rdquo; to store it here.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {cards.map((card) => (
              <div
                key={card._id}
                className="flex flex-col rounded-2xl border border-[#E7E3DA] bg-white p-5 shadow-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-xl font-semibold text-[#20211F]">
                      {card.title || card.hairstyleName}
                    </h3>
                    <p className="text-xs text-[#5F5E57]">
                      {card.hairstyleName} · Saved {formatDate(card.createdAt)}
                    </p>
                  </div>
                  {card.faceShapeEstimate && (
                    <span className="rounded-full bg-[#F7F5F0] px-2.5 py-0.5 text-[10px] font-semibold uppercase text-[#737A66]">
                      {card.faceShapeEstimate}
                    </span>
                  )}
                </div>

                <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-xl bg-[#FCFBF8] p-2.5 ring-1 ring-[#E7E3DA]/70">
                    <dt className="text-[10px] font-semibold uppercase text-[#5F5E57]">Top</dt>
                    <dd className="mt-0.5 font-medium text-[#20211F]">
                      {card.topStyle} ({card.topLength})
                    </dd>
                  </div>
                  <div className="rounded-xl bg-[#FCFBF8] p-2.5 ring-1 ring-[#E7E3DA]/70">
                    <dt className="text-[10px] font-semibold uppercase text-[#5F5E57]">Sides &amp; Fade</dt>
                    <dd className="mt-0.5 font-medium text-[#20211F]">
                      {card.sideStyle} · {card.fadeType}
                    </dd>
                  </div>
                </dl>

                {card.barberNotes && (
                  <p className="mt-2.5 rounded-xl bg-[#F7F5F0] px-3 py-2 text-xs text-[#20211F]">
                    <strong className="text-[#737A66]">Notes:</strong> {card.barberNotes}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#E7E3DA] pt-3">
                  <button
                    type="button"
                      onClick={() =>
                        setActiveCard({
                          id: card._id,
                          shareToken: card.shareToken,
                          isPublicShared: card.isPublicShared,
                          name: card.title || card.hairstyleName,
                          category: "men_hair",
                          referenceImageUrl:
                            card.referenceImageUrl ||
                            "/images/placeholders/men-hair-placeholder.svg",
                          maintenanceLevel: card.maintenanceLevel || "medium",
                          confirmedFaceShape: card.faceShapeEstimate,
                          hairCharacteristics: card.hairCharacteristics,
                          hairColorTone: card.hairColorTone,
                          barberBlueprint: card.barberBlueprint,
                          tryOnJobId: card.tryOnJobId,
                          tryOnPreviewUrl: card.tryOnPreviewUrl,
                          barberSpec: {
                            topStyle: card.topStyle,
                            topLength: card.topLength,
                            sideStyle: card.sideStyle,
                            fadeType: card.fadeType,
                            backStyle: card.backStyle,
                            beardDetails: card.beardDetails,
                            stylingInstructions: card.stylingInstructions,
                          },
                        })
                      }
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#242521] px-4 py-1.5 text-xs font-semibold text-[#F7F5F0] hover:bg-[#2F312B]"
                  >
                    <ClipboardList className="h-3.5 w-3.5 text-[#B69A70]" aria-hidden="true" />
                    View / Print
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingCard(card)}
                    className="inline-flex items-center gap-1 rounded-full border border-[#E7E3DA] bg-[#FCFBF8] px-3.5 py-1.5 text-xs font-semibold text-[#20211F] hover:border-[#B69A70]"
                  >
                    <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteCard(card._id)}
                    aria-label={`Delete Barber Card ${card.title || card.hairstyleName}`}
                    className="ml-auto inline-flex items-center justify-center rounded-full border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Saved Try-On Previews Lookbook Section */}
      <section id="lookbook" className="space-y-4">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5F5E57]">
              Virtual Try-On Lookbook
            </p>
            <h2 className="font-display mt-1 text-2xl font-semibold text-[#20211F]">
              Saved Try-On Previews ({lookbook.length})
            </h2>
          </div>
          <Link
            href="/analyze"
            className="text-xs font-semibold text-[#737A66] underline-offset-4 hover:underline"
          >
            Start New Session →
          </Link>
        </div>

        {lookbook.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#E7E3DA] bg-white p-8 text-center text-xs text-[#5F5E57]">
            <Sparkles className="mx-auto h-7 w-7 text-[#737A66]" aria-hidden="true" />
            <p className="mt-2 font-semibold text-[#20211F]">No saved try-on previews yet</p>
            <p className="mt-1">
              Open Virtual Try-On Studio after an analysis session and click &ldquo;Save to Lookbook&rdquo; to compare cuts here.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {lookbook.map((item) => (
              <div
                key={item.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-[#E7E3DA] bg-white shadow-xs transition-colors hover:border-[#B69A70]"
              >
                <div className="relative h-52 w-full bg-[#1A1B18]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.previewUrl}
                    alt={`${item.hairstyleName} try-on preview`}
                    className="h-full w-full object-cover"
                  />
                  <span
                    className={`absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                      item.isLiveGenerative
                        ? "bg-[#B69A70] text-[#20211F]"
                        : "bg-[#242521]/85 text-[#F7F5F0]"
                    }`}
                  >
                    {item.isLiveGenerative ? "AI Preview" : "On-Device Preview"}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-[#737A66]">
                    {formatDate(item.createdAt)} · {item.beardName}
                  </p>
                  <h3 className="font-display mt-1 text-lg font-semibold text-[#20211F]">
                    {item.hairstyleName}
                  </h3>
                  <p className="mt-1 flex-1 text-[11px] text-[#5F5E57]">
                    Model: <span className="font-mono">{item.modelUsed}</span>
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-[#E7E3DA] pt-3">
                    <button
                      type="button"
                      onClick={() => setActiveLookbook(item)}
                      className="inline-flex items-center gap-1 rounded-full bg-[#242521] px-3 py-1.5 text-xs font-semibold text-[#F7F5F0] hover:bg-[#2F312B]"
                    >
                      <Eye className="h-3.5 w-3.5 text-[#B69A70]" aria-hidden="true" />
                      Compare
                    </button>
                    {item.barberSpec && (
                      <button
                        type="button"
                        onClick={() => openLookbookBarberCard(item)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-1.5 text-xs font-semibold text-[#20211F] hover:border-[#B69A70]"
                      >
                        <ClipboardList className="h-3.5 w-3.5 text-[#737A66]" aria-hidden="true" />
                        Card
                      </button>
                    )}
                    <a
                      href={item.previewUrl}
                      download={`stylesense-lookbook-${item.id}.jpg`}
                      aria-label={`Download ${item.hairstyleName} preview`}
                      className="inline-flex items-center justify-center rounded-full border border-[#E7E3DA] p-1.5 text-[#20211F] hover:border-[#B69A70]"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                    <button
                      type="button"
                      onClick={() => handleDeleteLookbook(item.id)}
                      aria-label={`Delete saved preview ${item.hairstyleName}`}
                      className="ml-auto inline-flex items-center justify-center rounded-full border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <BarberCardModal style={activeCard} onClose={() => setActiveCard(null)} />
      <EditBarberCardModal
        card={editingCard}
        onClose={() => setEditingCard(null)}
        onSaved={(updated) =>
          setCards((prev) => prev.map((c) => (c._id === updated._id ? updated : c)))
        }
      />
      <LookbookComparisonModal
        item={activeLookbook}
        onClose={() => setActiveLookbook(null)}
        onOpenBarberCard={openLookbookBarberCard}
      />
    </div>
  );
}
