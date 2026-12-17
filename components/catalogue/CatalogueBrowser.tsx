"use client";

import { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import {
  Search,
  Bookmark,
  BookmarkCheck,
  Scissors,
  ClipboardList,
  RefreshCw,
  Eye,
  X,
  ArrowUpDown,
} from "lucide-react";
import { PublicHeader } from "@/components/layout/PublicHeader";
import { PublicFooter } from "@/components/layout/PublicFooter";
import { BarberCardModal, type BarberCardStyle } from "@/components/ui/BarberCardModal";
import type { IBarberSpec } from "@/models/Style";

interface CatalogueStyle {
  _id: string;
  slug: string;
  name: string;
  category: "men_hair" | "women_hair" | "beard";
  description: string;
  referenceImageUrl: string;
  suitableFaceShapes: string[];
  suitableTextures: string[];
  suitableLengths: string[];
  maintenanceLevel: "low" | "medium" | "high";
  groomingFrequency?: string;
  potentialLimitations?: string;
  pairedBeardSlugs?: string[];
  barberSpec: IBarberSpec;
}

const MAINT_ORDER: Record<string, number> = { low: 1, medium: 2, high: 3 };

function formatLabel(val: string): string {
  return val
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function CatalogueBrowser({ mode }: { mode: "hairstyles" | "beards" }) {
  const { status: authStatus } = useSession();
  const [styles, setStyles] = useState<CatalogueStyle[]>([]);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [subCategory, setSubCategory] = useState<string>(
    mode === "beards" ? "beard" : "all_hair"
  );
  const [faceShape, setFaceShape] = useState("all");
  const [maintenance, setMaintenance] = useState("all");
  const [sortBy, setSortBy] = useState<"default" | "name_asc" | "maint_asc" | "maint_desc">(
    "default"
  );
  const [q, setQ] = useState("");
  const [activeCard, setActiveCard] = useState<BarberCardStyle | null>(null);
  const [detailStyle, setDetailStyle] = useState<CatalogueStyle | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams();
        if (mode === "beards") {
          params.set("category", "beard");
        } else if (subCategory !== "all_hair") {
          params.set("category", subCategory);
        }
        if (faceShape !== "all") params.set("faceShape", faceShape);
        if (maintenance !== "all") params.set("maintenance", maintenance);
        if (q.trim()) params.set("q", q.trim());

        const res = await fetch(`/api/catalogue?${params.toString()}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not load catalogue.");

        let list: CatalogueStyle[] = data.styles || [];
        if (mode === "hairstyles" && subCategory === "all_hair") {
          list = list.filter((s) => s.category === "men_hair" || s.category === "women_hair");
        }

        if (active) setStyles(list);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Failed to load catalogue.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [mode, subCategory, faceShape, maintenance, q, reloadKey]);

  useEffect(() => {
    if (!detailStyle) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDetailStyle(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [detailStyle]);

  useEffect(() => {
    if (authStatus !== "authenticated") return;
    fetch("/api/saved")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.savedStyles) {
          setSavedIds(
            new Set(d.savedStyles.map((item: { style: { _id: string } }) => item.style._id))
          );
        }
      })
      .catch(() => { });
  }, [authStatus]);

  const sortedStyles = useMemo(() => {
    const copy = [...styles];
    if (sortBy === "name_asc") {
      copy.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === "maint_asc") {
      copy.sort(
        (a, b) =>
          (MAINT_ORDER[a.maintenanceLevel] ?? 2) - (MAINT_ORDER[b.maintenanceLevel] ?? 2)
      );
    } else if (sortBy === "maint_desc") {
      copy.sort(
        (a, b) =>
          (MAINT_ORDER[b.maintenanceLevel] ?? 2) - (MAINT_ORDER[a.maintenanceLevel] ?? 2)
      );
    }
    return copy;
  }, [styles, sortBy]);

  async function toggleSave(style: CatalogueStyle) {
    setSaveMessage("");
    if (authStatus !== "authenticated") {
      setSaveMessage("Log in or create an account to bookmark styles to your studio dashboard.");
      return;
    }

    const isSaved = savedIds.has(style._id);
    try {
      if (isSaved) {
        const res = await fetch(`/api/saved?styleId=${encodeURIComponent(style._id)}`, {
          method: "DELETE",
        });
        if (res.ok) {
          setSavedIds((prev) => {
            const next = new Set(prev);
            next.delete(style._id);
            return next;
          });
        }
      } else {
        const res = await fetch("/api/saved", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ styleId: style._id }),
        });
        if (res.ok) {
          setSavedIds((prev) => new Set(prev).add(style._id));
        }
      }
    } catch {
      setSaveMessage("Could not update saved style right now.");
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#20211F]">
      <PublicHeader />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6">
        {/* Editorial Heading */}
        <div className="flex flex-col justify-between gap-4 border-b border-[#E7E3DA] pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B69A70]">
              {mode === "hairstyles" ? "Hairstyle Library" : "Beard & Facial Hair Library"}
            </p>
            <h1 className="font-display mt-1 text-3xl font-semibold text-[#20211F] sm:text-4xl">
              {mode === "hairstyles"
                ? "Curated Men's & Women's Hairstyles"
                : "Curated Beard Style Catalogue"}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[#77766F]">
              Filter by face-shape compatibility, daily maintenance, and category—inspect full cut
              specifications, or open any style&apos;s print-ready Barber Reference Card.
            </p>
          </div>
          <p className="shrink-0 text-xs font-medium text-[#77766F]">
            {loading ? "Loading..." : `${sortedStyles.length} styles displayed`}
          </p>
        </div>

        {/* Accessible Filters & Sorting */}
        <section
          aria-label="Catalogue filters"
          className="grid gap-3 rounded-2xl border border-[#E7E3DA] bg-white p-4 sm:grid-cols-2 lg:grid-cols-5"
        >
          <div className="relative">
            <label htmlFor="catalogue-search" className="sr-only">
              Search styles
            </label>
            <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[#77766F]" />
            <input
              id="catalogue-search"
              name="q"
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search styles..."
              className="h-10 w-full rounded-xl border border-[#E7E3DA] bg-[#F7F5F0]/50 pr-3 pl-9 text-sm text-[#20211F] placeholder:text-[#77766F] focus:border-[#B69A70] focus:bg-white focus:outline-none"
            />
          </div>

          {mode === "hairstyles" && (
            <div>
              <label htmlFor="catalogue-category" className="sr-only">
                Hairstyle category
              </label>
              <select
                id="catalogue-category"
                name="category"
                value={subCategory}
                onChange={(e) => setSubCategory(e.target.value)}
                aria-label="Hairstyle category"
                className="h-10 w-full rounded-xl border border-[#E7E3DA] bg-white px-3 text-sm text-[#20211F] focus:border-[#B69A70] focus:outline-none"
              >
                <option value="all_hair">All Categories</option>
                <option value="men_hair">Men&apos;s Hairstyles</option>
                <option value="women_hair">Women&apos;s Hairstyles</option>
              </select>
            </div>
          )}

          <div>
            <label htmlFor="catalogue-face-shape" className="sr-only">
              Face shape filter
            </label>
            <select
              id="catalogue-face-shape"
              name="faceShape"
              value={faceShape}
              onChange={(e) => setFaceShape(e.target.value)}
              aria-label="Face shape filter"
              className="h-10 w-full rounded-xl border border-[#E7E3DA] bg-white px-3 text-sm text-[#20211F] focus:border-[#B69A70] focus:outline-none"
            >
              <option value="all">All Face Shapes</option>
              <option value="oval">Oval</option>
              <option value="round">Round</option>
              <option value="square">Square</option>
              <option value="oblong">Oblong</option>
              <option value="heart">Heart</option>
              <option value="diamond">Diamond</option>
            </select>
          </div>

          <div>
            <label htmlFor="catalogue-maintenance" className="sr-only">
              Maintenance level filter
            </label>
            <select
              id="catalogue-maintenance"
              name="maintenance"
              value={maintenance}
              onChange={(e) => setMaintenance(e.target.value)}
              aria-label="Maintenance level filter"
              className="h-10 w-full rounded-xl border border-[#E7E3DA] bg-white px-3 text-sm text-[#20211F] focus:border-[#B69A70] focus:outline-none"
            >
              <option value="all">Any Maintenance</option>
              <option value="low">Low Maintenance</option>
              <option value="medium">Medium Maintenance</option>
              <option value="high">High Maintenance</option>
            </select>
          </div>

          <div className="relative">
            <label htmlFor="catalogue-sort" className="sr-only">
              Sort styles
            </label>
            <ArrowUpDown className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[#77766F]" />
            <select
              id="catalogue-sort"
              name="sort"
              value={sortBy}
              onChange={(e) =>
                setSortBy(
                  e.target.value as "default" | "name_asc" | "maint_asc" | "maint_desc"
                )
              }
              aria-label="Sort styles"
              className="h-10 w-full rounded-xl border border-[#E7E3DA] bg-white pr-3 pl-9 text-sm text-[#20211F] focus:border-[#B69A70] focus:outline-none"
            >
              <option value="default">Sort: Featured</option>
              <option value="name_asc">Name: A to Z</option>
              <option value="maint_asc">Upkeep: Low to High</option>
              <option value="maint_desc">Upkeep: High to Low</option>
            </select>
          </div>
        </section>

        {(q.trim() ||
          faceShape !== "all" ||
          maintenance !== "all" ||
          (mode === "hairstyles" && subCategory !== "all_hair")) && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-medium text-[#5F5E57]">Active filters:</span>
            {q.trim() && (
              <button
                type="button"
                onClick={() => setQ("")}
                className="inline-flex items-center gap-1 rounded-full border border-[#E7E3DA] bg-white px-3 py-1 font-medium text-[#20211F] hover:border-[#B69A70]"
              >
                Search: &ldquo;{q.trim()}&rdquo; <X className="h-3 w-3" aria-hidden="true" />
              </button>
            )}
            {mode === "hairstyles" && subCategory !== "all_hair" && (
              <button
                type="button"
                onClick={() => setSubCategory("all_hair")}
                className="inline-flex items-center gap-1 rounded-full border border-[#E7E3DA] bg-white px-3 py-1 font-medium text-[#20211F] hover:border-[#B69A70]"
              >
                {formatLabel(subCategory)} <X className="h-3 w-3" aria-hidden="true" />
              </button>
            )}
            {faceShape !== "all" && (
              <button
                type="button"
                onClick={() => setFaceShape("all")}
                className="inline-flex items-center gap-1 rounded-full border border-[#E7E3DA] bg-white px-3 py-1 font-medium text-[#20211F] hover:border-[#B69A70]"
              >
                Shape: {formatLabel(faceShape)} <X className="h-3 w-3" aria-hidden="true" />
              </button>
            )}
            {maintenance !== "all" && (
              <button
                type="button"
                onClick={() => setMaintenance("all")}
                className="inline-flex items-center gap-1 rounded-full border border-[#E7E3DA] bg-white px-3 py-1 font-medium text-[#20211F] hover:border-[#B69A70]"
              >
                Upkeep: {formatLabel(maintenance)} <X className="h-3 w-3" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setQ("");
                setFaceShape("all");
                setMaintenance("all");
                setSubCategory(mode === "beards" ? "beard" : "all_hair");
                setSortBy("default");
              }}
              className="ml-1 font-semibold text-[#737A66] underline underline-offset-2 hover:text-[#20211F]"
            >
              Reset all
            </button>
          </div>
        )}

        {saveMessage && (
          <div
            role="status"
            className="rounded-xl border border-[#B69A70]/45 bg-white px-4 py-3 text-xs font-medium text-[#20211F]"
          >
            {saveMessage}
          </div>
        )}

        {/* Loading, Error, Empty, and Grid States */}
        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-80 animate-pulse rounded-2xl border border-[#E7E3DA] bg-white/70 p-4"
              />
            ))}
          </div>
        ) : error ? (
          <div
            role="alert"
            className="flex flex-col items-center justify-center rounded-2xl border border-[#9E3F3B]/30 bg-white p-8 text-center"
          >
            <p className="text-sm font-semibold text-[#9E3F3B]">{error}</p>
            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#242521] px-4 py-2 text-xs font-semibold text-white"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        ) : sortedStyles.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#E7E3DA] bg-white p-12 text-center">
            <Scissors className="mx-auto h-8 w-8 text-[#B69A70]" />
            <p className="mt-3 text-base font-semibold text-[#20211F]">
              No styles match your current filters
            </p>
            <p className="mt-1 text-xs text-[#77766F]">
              Clear your search or reset filters to explore the full catalogue.
            </p>
            <button
              type="button"
              onClick={() => {
                setQ("");
                setFaceShape("all");
                setMaintenance("all");
                setSubCategory(mode === "beards" ? "beard" : "all_hair");
              }}
              className="mt-4 rounded-xl border border-[#E7E3DA] bg-[#F7F5F0] px-4 py-2 text-xs font-semibold text-[#20211F] hover:border-[#B69A70]"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {sortedStyles.map((style) => {
              const isSaved = savedIds.has(style._id);
              return (
                <article
                  key={style._id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-[#E7E3DA] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#B69A70]/80 hover:shadow-md"
                >
                  <div className="relative h-44 w-full border-b border-[#E7E3DA] bg-[#F7F5F0]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={style.referenceImageUrl}
                      alt={`${style.name} reference schematic`}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute top-3 left-3 rounded-full bg-[#242521] px-2.5 py-0.5 text-[11px] font-medium text-[#F7F5F0]">
                      {formatLabel(style.category)}
                    </span>
                    <span className="absolute top-3 right-3 rounded-full border border-[#E7E3DA] bg-white/95 px-2.5 py-0.5 text-[11px] font-medium text-[#20211F]">
                      {formatLabel(style.maintenanceLevel)} Upkeep
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <h2 className="font-display text-2xl font-semibold leading-snug text-[#20211F]">
                      {style.name}
                    </h2>
                    <p className="mt-1.5 flex-1 text-xs leading-relaxed text-[#77766F]">
                      {style.description}
                    </p>

                    <div className="mt-3 space-y-2 border-t border-[#E7E3DA] pt-3 text-[11px] text-[#77766F]">
                      <div className="flex flex-wrap gap-1.5">
                        {style.suitableFaceShapes.slice(0, 4).map((shape) => (
                          <span
                            key={shape}
                            className="rounded-md bg-[#F7F5F0] px-2 py-0.5 font-medium capitalize text-[#20211F]"
                          >
                            {shape}
                          </span>
                        ))}
                      </div>
                      <p>
                        <strong className="font-semibold text-[#20211F]">Textures:</strong>{" "}
                        {style.suitableTextures.map(formatLabel).join(", ")} ·{" "}
                        <strong className="font-semibold text-[#20211F]">Lengths:</strong>{" "}
                        {style.suitableLengths.map(formatLabel).join(", ")}
                      </p>
                      {style.groomingFrequency && (
                        <p>
                          <strong className="font-semibold text-[#20211F]">Grooming:</strong>{" "}
                          {style.groomingFrequency}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 flex items-center gap-2 border-t border-[#E7E3DA] pt-3">
                      <button
                        type="button"
                        onClick={() => setDetailStyle(style)}
                        className="inline-flex h-9 items-center justify-center gap-1 rounded-xl border border-[#E7E3DA] bg-[#F7F5F0] px-3 text-xs font-semibold text-[#20211F] transition hover:border-[#B69A70]"
                      >
                        <Eye className="h-3.5 w-3.5 text-[#737A66]" />
                        Details
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveCard(style)}
                        className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#242521] px-3 text-xs font-semibold text-white transition hover:bg-[#32342E]"
                      >
                        <ClipboardList className="h-3.5 w-3.5 text-[#B69A70]" />
                        Barber Card
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleSave(style)}
                        aria-label={isSaved ? `Remove ${style.name} from saved` : `Save ${style.name}`}
                        className={`inline-flex h-9 items-center justify-center gap-1 rounded-xl border px-3 text-xs font-semibold transition ${isSaved
                          ? "border-[#737A66] bg-[#737A66]/10 text-[#20211F]"
                          : "border-[#E7E3DA] text-[#77766F] hover:border-[#B69A70] hover:text-[#20211F]"
                          }`}
                      >
                        {isSaved ? (
                          <BookmarkCheck className="h-3.5 w-3.5 text-[#737A66]" />
                        ) : (
                          <Bookmark className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Style Details Drawer/Modal */}
      {detailStyle && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${detailStyle.name} full details`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#242521]/60 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#E7E3DA] bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3 border-b border-[#E7E3DA] pb-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#B69A70]">
                  {formatLabel(detailStyle.category)} · {formatLabel(detailStyle.maintenanceLevel)}{" "}
                  Upkeep
                </p>
                <h2 className="font-display mt-0.5 text-2xl font-semibold text-[#20211F]">
                  {detailStyle.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDetailStyle(null)}
                aria-label="Close style details"
                className="rounded-lg p-1 text-[#77766F] hover:bg-[#F7F5F0] hover:text-[#20211F]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs leading-relaxed text-[#77766F]">
              <p className="text-sm text-[#20211F]">{detailStyle.description}</p>
              <div className="rounded-xl border border-[#E7E3DA] bg-[#F7F5F0] p-3.5 space-y-1.5">
                <p>
                  <strong className="text-[#20211F]">Suitable Face Shapes:</strong>{" "}
                  {detailStyle.suitableFaceShapes.map(formatLabel).join(", ")}
                </p>
                <p>
                  <strong className="text-[#20211F]">Compatible Textures:</strong>{" "}
                  {detailStyle.suitableTextures.map(formatLabel).join(", ")}
                </p>
                <p>
                  <strong className="text-[#20211F]">Recommended Lengths:</strong>{" "}
                  {detailStyle.suitableLengths.map(formatLabel).join(", ")}
                </p>
                {detailStyle.groomingFrequency && (
                  <p>
                    <strong className="text-[#20211F]">Grooming Frequency:</strong>{" "}
                    {detailStyle.groomingFrequency}
                  </p>
                )}
                {detailStyle.pairedBeardSlugs && detailStyle.pairedBeardSlugs.length > 0 && (
                  <p>
                    <strong className="text-[#20211F]">Suggested Beard Pairings:</strong>{" "}
                    {detailStyle.pairedBeardSlugs.map((s) => formatLabel(s.replace(/-/g, " "))).join(", ")}
                  </p>
                )}
                {detailStyle.potentialLimitations && (
                  <p className="text-[#9A6B25]">
                    <strong>Considerations:</strong> {detailStyle.potentialLimitations}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const s = detailStyle;
                  setDetailStyle(null);
                  setActiveCard(s);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#242521] px-4 py-2 text-xs font-semibold text-white"
              >
                <ClipboardList className="h-3.5 w-3.5 text-[#B69A70]" />
                Open Barber Card
              </button>
              <button
                type="button"
                onClick={() => setDetailStyle(null)}
                className="rounded-xl border border-[#E7E3DA] px-4 py-2 text-xs font-semibold text-[#20211F]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <BarberCardModal style={activeCard} onClose={() => setActiveCard(null)} />
      <PublicFooter />
    </div>
  );
}
