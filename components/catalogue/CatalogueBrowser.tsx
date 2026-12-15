"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  Search,
  Bookmark,
  BookmarkCheck,
  Scissors,
  Loader2,
  ClipboardList,
  ArrowLeft,
} from "lucide-react";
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
  maintenanceLevel: "low" | "medium" | "high";
  barberSpec: IBarberSpec;
}

export function CatalogueBrowser({ mode }: { mode: "hairstyles" | "beards" }) {
  const { status: authStatus } = useSession();
  const [styles, setStyles] = useState<CatalogueStyle[]>([]);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");

  const [subCategory, setSubCategory] = useState<string>(
    mode === "beards" ? "beard" : "all_hair"
  );
  const [faceShape, setFaceShape] = useState("all");
  const [maintenance, setMaintenance] = useState("all");
  const [q, setQ] = useState("");
  const [activeCard, setActiveCard] = useState<BarberCardStyle | null>(null);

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
  }, [mode, subCategory, faceShape, maintenance, q]);

  useEffect(() => {
    if (authStatus !== "authenticated") return;
    fetch("/api/saved")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.savedStyles) {
          setSavedIds(new Set(d.savedStyles.map((item: { style: { _id: string } }) => item.style._id)));
        }
      })
      .catch(() => {});
  }, [authStatus]);

  async function toggleSave(style: CatalogueStyle) {
    setSaveMessage("");
    if (authStatus !== "authenticated") {
      setSaveMessage("Log in to bookmark hairstyles and beard styles to your dashboard.");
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
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href={authStatus === "authenticated" ? "/dashboard" : "/"}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
            >
              <ArrowLeft className="h-4 w-4" />
              {authStatus === "authenticated" ? "Dashboard" : "Home"}
            </Link>
            <span className="text-slate-300">|</span>
            <span className="text-sm font-bold text-slate-900">
              {mode === "hairstyles" ? "Hairstyle Catalogue" : "Beard Catalogue"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href={mode === "hairstyles" ? "/catalogue/beards" : "/catalogue/hairstyles"}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              {mode === "hairstyles" ? "Beard Catalogue ->" : "<- Hairstyle Catalogue"}
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              {mode === "hairstyles"
                ? "Curated Men's & Women's Hairstyles"
                : "Curated Beard Style Catalogue"}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Filter by face shape and maintenance level, bookmark favourites, or open any
              style&apos;s Barber Reference Card.
            </p>
          </div>
        </div>

        {/* Filters */}
        <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search styles..."
              className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
            />
          </div>

          {mode === "hairstyles" && (
            <select
              value={subCategory}
              onChange={(e) => setSubCategory(e.target.value)}
              aria-label="Hairstyle category"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
            >
              <option value="all_hair">All Hairstyles</option>
              <option value="men_hair">Men&apos;s Hairstyles</option>
              <option value="women_hair">Women&apos;s Hairstyles</option>
            </select>
          )}

          <select
            value={faceShape}
            onChange={(e) => setFaceShape(e.target.value)}
            aria-label="Face shape filter"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
          >
            <option value="all">All Face Shapes</option>
            <option value="oval">Oval</option>
            <option value="round">Round</option>
            <option value="square">Square</option>
            <option value="oblong">Oblong</option>
            <option value="heart">Heart</option>
            <option value="diamond">Diamond</option>
          </select>

          <select
            value={maintenance}
            onChange={(e) => setMaintenance(e.target.value)}
            aria-label="Maintenance level filter"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
          >
            <option value="all">Any Maintenance</option>
            <option value="low">Low Maintenance</option>
            <option value="medium">Medium Maintenance</option>
            <option value="high">High Maintenance</option>
          </select>
        </div>

        {saveMessage && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-800">
            {saveMessage}
          </div>
        )}

        {loading ? (
          <div className="flex min-h-[35vh] items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-teal-600" />
            Loading curated styles...
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
            {error}
          </div>
        ) : styles.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <Scissors className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-2 text-sm font-semibold text-slate-800">
              No styles match your current filters
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Try clearing your search or selecting &ldquo;All Face Shapes&rdquo;.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {styles.map((style) => {
              const isSaved = savedIds.has(style._id);
              return (
                <article
                  key={style._id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-shadow hover:shadow-md"
                >
                  <div className="relative h-48 w-full bg-slate-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={style.referenceImageUrl}
                      alt={style.name}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute top-3 left-3 rounded-full bg-slate-900/80 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-white backdrop-blur-xs">
                      {style.category.replace("_", " ")}
                    </span>
                    <span className="absolute top-3 right-3 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-slate-800">
                      {style.maintenanceLevel} upkeep
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-4">
                    <h2 className="text-base font-bold text-slate-900">{style.name}</h2>
                    <p className="mt-1.5 flex-1 text-xs leading-relaxed text-slate-600">
                      {style.description}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {style.suitableFaceShapes.slice(0, 4).map((shape) => (
                        <span
                          key={shape}
                          className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium capitalize text-slate-700"
                        >
                          {shape}
                        </span>
                      ))}
                    </div>

                    <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3">
                      <button
                        type="button"
                        onClick={() => setActiveCard(style)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        <ClipboardList className="h-3.5 w-3.5 text-teal-400" />
                        Barber Card
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleSave(style)}
                        aria-label={isSaved ? "Remove from saved styles" : "Save style"}
                        className={`inline-flex items-center justify-center gap-1 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                          isSaved
                            ? "border-teal-600 bg-teal-50 text-teal-800"
                            : "border-slate-200 text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {isSaved ? (
                          <>
                            <BookmarkCheck className="h-3.5 w-3.5" />
                            Saved
                          </>
                        ) : (
                          <>
                            <Bookmark className="h-3.5 w-3.5" />
                            Save
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <BarberCardModal style={activeCard} onClose={() => setActiveCard(null)} />
    </div>
  );
}
