"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Download, Edit3, Eye, EyeOff, Loader2, Plus, Scissors, Search, Star, X } from "lucide-react";

interface StyleRecord {
  _id: string;
  slug: string;
  name: string;
  category: "men_hair" | "women_hair" | "beard";
  description: string;
  maintenanceLevel: "low" | "medium" | "high";
  isActive?: boolean;
  barberSpec: {
    topStyle: string;
    topLength: string;
    sideStyle: string;
    fadeType: string;
    backStyle: string;
    beardDetails?: string;
    stylingInstructions: string;
  };
}

interface CelebrityRecord {
  _id: string;
  slug: string;
  name: string;
  genderFocus: "mens" | "womens" | "all";
  faceShapes: string[];
  imageUrl: string;
  hairStyleName: string;
  beardStyle: string;
  isActive?: boolean;
  barberBlueprint: {
    clipperGuards: string;
    topScissorTechnique: string;
    hairlineNapeDetails: string;
    beardMustacheTrim: string;
    stylingProducts: string;
    readThisToBarber: string;
  };
}

export default function AdminCataloguePage() {
  const [tab, setTab] = useState<"styles" | "celebrities">("styles");
  const [styles, setStyles] = useState<StyleRecord[]>([]);
  const [celebrities, setCelebrities] = useState<CelebrityRecord[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "hidden">("all");
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const [editingCeleb, setEditingCeleb] = useState<CelebrityRecord | null>(null);
  const [editingStyle, setEditingStyle] = useState<StyleRecord | null>(null);
  const [showAddStyle, setShowAddStyle] = useState(false);
  const [saving, setSaving] = useState(false);

  const [newStyle, setNewStyle] = useState({
    slug: "",
    name: "",
    category: "men_hair" as "men_hair" | "women_hair" | "beard",
    description: "",
    maintenanceLevel: "medium" as "low" | "medium" | "high",
    topStyle: "",
    topLength: "",
    sideStyle: "",
    fadeType: "",
    backStyle: "",
    stylingInstructions: "",
  });

  async function loadAll() {
    setLoading(true);
    setError("");
    try {
      const [sRes, cRes] = await Promise.all([
        fetch("/api/admin/styles", { cache: "no-store" }),
        fetch("/api/admin/celebrities", { cache: "no-store" }),
      ]);
      const [sJson, cJson] = await Promise.all([sRes.json(), cRes.json()]);
      if (!sRes.ok) throw new Error(sJson.error || "Unable to load styles.");
      if (!cRes.ok) throw new Error(cJson.error || "Unable to load celebrities.");
      setStyles(sJson.styles ?? []);
      setCelebrities(cJson.celebrities ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load CMS data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadAll();
  }, []);

  const filteredStyles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return styles.filter((s) => {
      const isAct = s.isActive !== false;
      if (statusFilter === "active" && !isAct) return false;
      if (statusFilter === "hidden" && isAct) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.slug.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q)
      );
    });
  }, [styles, search, statusFilter]);

  const filteredCelebrities = useMemo(() => {
    const q = search.trim().toLowerCase();
    return celebrities.filter((c) => {
      const isAct = c.isActive !== false;
      if (statusFilter === "active" && !isAct) return false;
      if (statusFilter === "hidden" && isAct) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.hairStyleName.toLowerCase().includes(q) ||
        c.faceShapes.some((f) => f.includes(q))
      );
    });
  }, [celebrities, search, statusFilter]);

  function handleExportCatalogueJson() {
    const payload = {
      exportedAt: new Date().toISOString(),
      stylesCount: styles.length,
      celebritiesCount: celebrities.length,
      styles,
      celebrities,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `stylesense-catalogue-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function toggleStyleActive(style: StyleRecord) {
    setNotice("");
    setError("");
    const nextActive = style.isActive === false;
    const res = await fetch("/api/admin/styles", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: style._id, isActive: nextActive }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Failed to toggle style visibility.");
      return;
    }
    setStyles((prev) => prev.map((s) => (s._id === style._id ? { ...s, isActive: nextActive } : s)));
    setNotice(`"${style.name}" is now ${nextActive ? "visible" : "hidden"} in public catalogues.`);
  }

  async function toggleCelebrityActive(celeb: CelebrityRecord) {
    setNotice("");
    setError("");
    const nextActive = celeb.isActive === false;
    const res = await fetch("/api/admin/celebrities", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: celeb._id, isActive: nextActive }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Failed to toggle celebrity visibility.");
      return;
    }
    setCelebrities((prev) =>
      prev.map((c) => (c._id === celeb._id ? { ...c, isActive: nextActive } : c))
    );
    setNotice(`"${celeb.name}" is now ${nextActive ? "visible" : "hidden"} in Celebrity Lookbook.`);
  }

  async function handleSaveStyleEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingStyle) return;
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/admin/styles", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingStyle._id,
          name: editingStyle.name,
          description: editingStyle.description,
          maintenanceLevel: editingStyle.maintenanceLevel,
          barberSpec: editingStyle.barberSpec,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to update style.");
      setStyles((prev) => prev.map((s) => (s._id === editingStyle._id ? json.style : s)));
      setEditingStyle(null);
      setNotice(`Updated style "${json.style.name}" and logged to Audit Trail.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveCelebrityEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingCeleb) return;
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/admin/celebrities", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingCeleb._id,
          hairStyleName: editingCeleb.hairStyleName,
          beardStyle: editingCeleb.beardStyle,
          barberBlueprint: editingCeleb.barberBlueprint,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to update celebrity blueprint.");
      setCelebrities((prev) =>
        prev.map((c) => (c._id === editingCeleb._id ? json.celebrity : c))
      );
      setEditingCeleb(null);
      setNotice(`Updated "${json.celebrity.name}" Barber Blueprint and logged to Audit Trail.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setSaving(false);
    }
  }

  async function handleAddStyle(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/admin/styles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: newStyle.slug.trim().toLowerCase(),
          name: newStyle.name.trim(),
          category: newStyle.category,
          description: newStyle.description.trim(),
          referenceImageUrl: "/images/placeholders/men-hair-placeholder.svg",
          suitableFaceShapes: ["oval", "square"],
          suitableTextures: ["straight", "wavy"],
          suitableLengths: ["short", "medium"],
          suitableDensities: ["medium", "thick"],
          maintenanceLevel: newStyle.maintenanceLevel,
          styleVibes: ["modern"],
          pairedBeardSlugs: [],
          inpaintingPromptHint: `${newStyle.name.trim()} — ${newStyle.topStyle.trim()}`,
          barberSpec: {
            topStyle: newStyle.topStyle.trim(),
            topLength: newStyle.topLength.trim(),
            sideStyle: newStyle.sideStyle.trim(),
            fadeType: newStyle.fadeType.trim(),
            backStyle: newStyle.backStyle.trim(),
            stylingInstructions: newStyle.stylingInstructions.trim(),
          },
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Unable to create style.");
      setStyles((prev) => [json.style, ...prev.filter((s) => s._id !== json.style._id)]);
      setShowAddStyle(false);
      setNotice(`Created style "${json.style.name}" and logged to Audit Trail.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Creation failed.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#E7E3DA] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab("styles")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              tab === "styles"
                ? "bg-[#242521] text-white"
                : "border border-[#E7E3DA] bg-[#FCFBF8] text-[#5F5E57]"
            }`}
          >
            <Scissors className="h-3.5 w-3.5" aria-hidden="true" />
            Curated Styles ({styles.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("celebrities")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              tab === "celebrities"
                ? "bg-[#242521] text-white"
                : "border border-[#E7E3DA] bg-[#FCFBF8] text-[#5F5E57]"
            }`}
          >
            <Star className="h-3.5 w-3.5" aria-hidden="true" />
            Celebrity Lookbook ({celebrities.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter active status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "all" | "active" | "hidden")}
            className="rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-2.5 py-2 text-xs text-[#20211F]"
          >
            <option value="all">All Status</option>
            <option value="active">Active Only</option>
            <option value="hidden">Hidden Only</option>
          </select>
          <div className="relative flex-1 sm:w-56">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5F5E57]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter styles or celebrities..."
              className="w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] py-2 pl-9 pr-3 text-xs text-[#20211F]"
            />
          </div>
          <button
            type="button"
            onClick={handleExportCatalogueJson}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-xs font-semibold text-[#20211F] hover:border-[#B69A70]"
          >
            <Download className="h-3.5 w-3.5 text-[#565C4B]" aria-hidden="true" />
            Export JSON
          </button>
          {tab === "styles" && (
            <button
              type="button"
              onClick={() => setShowAddStyle(true)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#242521] px-3.5 py-2 text-xs font-semibold text-white"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Style
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          {notice}
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-medium text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex min-h-[30vh] items-center justify-center gap-2 text-sm text-[#5F5E57]">
          <Loader2 className="h-5 w-5 animate-spin text-[#565C4B]" aria-hidden="true" />
          Loading catalogue records...
        </div>
      ) : tab === "styles" ? (
        <div className="grid gap-3 md:grid-cols-2">
          {filteredStyles.map((s) => {
            const active = s.isActive !== false;
            return (
              <div
                key={s._id}
                className="flex flex-col justify-between rounded-2xl border border-[#E7E3DA] bg-white p-4 shadow-xs"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-display text-lg font-semibold text-[#20211F]">{s.name}</p>
                      <p className="font-mono text-[11px] text-[#5F5E57]">
                        {s.slug} · {s.category} · {s.maintenanceLevel}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                        active
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
                          : "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
                      }`}
                    >
                      {active ? "Active" : "Hidden"}
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs text-[#5F5E57]">{s.description}</p>
                </div>

                <div className="mt-4 flex flex-wrap gap-2 border-t border-[#E7E3DA] pt-3">
                  <button
                    type="button"
                    onClick={() => toggleStyleActive(s)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-1.5 text-xs font-semibold text-[#20211F] hover:border-[#B69A70]"
                  >
                    {active ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    {active ? "Hide" : "Activate"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingStyle(s)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-1.5 text-xs font-semibold text-[#20211F] hover:border-[#B69A70]"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit Blueprint
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filteredCelebrities.map((c) => {
            const active = c.isActive !== false;
            return (
              <div
                key={c._id}
                className="flex flex-col justify-between rounded-2xl border border-[#E7E3DA] bg-white p-4 shadow-xs"
              >
                <div className="flex items-start gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={c.imageUrl}
                    alt={c.name}
                    className="h-14 w-14 shrink-0 rounded-xl border border-[#E7E3DA] object-cover object-top"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate font-display text-lg font-semibold text-[#20211F]">
                        {c.name}
                      </p>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          active
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
                            : "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
                        }`}
                      >
                        {active ? "Active" : "Hidden"}
                      </span>
                    </div>
                    <p className="truncate text-xs text-[#5F5E57]">{c.hairStyleName}</p>
                    <p className="mt-1 text-[11px] text-[#5F5E57]">
                      Shapes: {c.faceShapes.join(", ")}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2 border-t border-[#E7E3DA] pt-3">
                  <button
                    type="button"
                    onClick={() => toggleCelebrityActive(c)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-1.5 text-xs font-semibold text-[#20211F] hover:border-[#B69A70]"
                  >
                    {active ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    {active ? "Hide" : "Activate"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingCeleb(c)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-1.5 text-xs font-semibold text-[#20211F] hover:border-[#B69A70]"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit Blueprint &amp; Script
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit Celebrity Blueprint Modal */}
      {editingCeleb && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <form
            onSubmit={handleSaveCelebrityEdit}
            className="max-h-[90vh] w-full max-w-xl space-y-4 overflow-y-auto rounded-3xl border border-[#E7E3DA] bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-semibold text-[#20211F]">
                Edit {editingCeleb.name} Barber Blueprint
              </h3>
              <button
                type="button"
                onClick={() => setEditingCeleb(null)}
                className="rounded-lg p-1 text-[#5F5E57] hover:text-[#20211F]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <label className="block">
                <span className="font-semibold text-[#20211F]">Hairstyle Name</span>
                <input
                  type="text"
                  required
                  value={editingCeleb.hairStyleName}
                  onChange={(e) =>
                    setEditingCeleb({ ...editingCeleb, hairStyleName: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-[#E7E3DA] px-3 py-2"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-[#20211F]">Clipper Guards</span>
                <input
                  type="text"
                  required
                  value={editingCeleb.barberBlueprint.clipperGuards}
                  onChange={(e) =>
                    setEditingCeleb({
                      ...editingCeleb,
                      barberBlueprint: {
                        ...editingCeleb.barberBlueprint,
                        clipperGuards: e.target.value,
                      },
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-[#E7E3DA] px-3 py-2"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-[#20211F]">Top Scissor Technique</span>
                <input
                  type="text"
                  required
                  value={editingCeleb.barberBlueprint.topScissorTechnique}
                  onChange={(e) =>
                    setEditingCeleb({
                      ...editingCeleb,
                      barberBlueprint: {
                        ...editingCeleb.barberBlueprint,
                        topScissorTechnique: e.target.value,
                      },
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-[#E7E3DA] px-3 py-2"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-[#20211F]">
                  &ldquo;Read This to Your Barber&rdquo; Script
                </span>
                <textarea
                  rows={4}
                  required
                  value={editingCeleb.barberBlueprint.readThisToBarber}
                  onChange={(e) =>
                    setEditingCeleb({
                      ...editingCeleb,
                      barberBlueprint: {
                        ...editingCeleb.barberBlueprint,
                        readThisToBarber: e.target.value,
                      },
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-[#E7E3DA] px-3 py-2"
                />
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingCeleb(null)}
                className="rounded-full border border-[#E7E3DA] px-4 py-2 text-xs font-semibold text-[#20211F]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-[#242521] px-5 py-2 text-xs font-semibold text-white"
              >
                {saving ? "Saving..." : "Save Blueprint"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Style Modal */}
      {editingStyle && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <form
            onSubmit={handleSaveStyleEdit}
            className="max-h-[90vh] w-full max-w-xl space-y-4 overflow-y-auto rounded-3xl border border-[#E7E3DA] bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-semibold text-[#20211F]">
                Edit Style: {editingStyle.name}
              </h3>
              <button
                type="button"
                onClick={() => setEditingStyle(null)}
                className="rounded-lg p-1 text-[#5F5E57]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <label className="block">
                <span className="font-semibold text-[#20211F]">Top Style</span>
                <input
                  type="text"
                  required
                  value={editingStyle.barberSpec.topStyle}
                  onChange={(e) =>
                    setEditingStyle({
                      ...editingStyle,
                      barberSpec: { ...editingStyle.barberSpec, topStyle: e.target.value },
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-[#E7E3DA] px-3 py-2"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-[#20211F]">Side Style &amp; Fade</span>
                <input
                  type="text"
                  required
                  value={editingStyle.barberSpec.sideStyle}
                  onChange={(e) =>
                    setEditingStyle({
                      ...editingStyle,
                      barberSpec: { ...editingStyle.barberSpec, sideStyle: e.target.value },
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-[#E7E3DA] px-3 py-2"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-[#20211F]">Styling Instructions</span>
                <textarea
                  rows={3}
                  required
                  value={editingStyle.barberSpec.stylingInstructions}
                  onChange={(e) =>
                    setEditingStyle({
                      ...editingStyle,
                      barberSpec: {
                        ...editingStyle.barberSpec,
                        stylingInstructions: e.target.value,
                      },
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-[#E7E3DA] px-3 py-2"
                />
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingStyle(null)}
                className="rounded-full border border-[#E7E3DA] px-4 py-2 text-xs font-semibold text-[#20211F]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-[#242521] px-5 py-2 text-xs font-semibold text-white"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Style Modal */}
      {showAddStyle && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <form
            onSubmit={handleAddStyle}
            className="max-h-[90vh] w-full max-w-xl space-y-3 overflow-y-auto rounded-3xl border border-[#E7E3DA] bg-white p-6 shadow-xl text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-semibold text-[#20211F]">
                Add New Curated Style
              </h3>
              <button
                type="button"
                onClick={() => setShowAddStyle(false)}
                className="rounded-lg p-1 text-[#5F5E57]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="font-semibold text-[#20211F]">Slug (lowercase-hyphen)</span>
                <input
                  type="text"
                  required
                  placeholder="modern-textured-quiff"
                  value={newStyle.slug}
                  onChange={(e) => setNewStyle({ ...newStyle, slug: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#E7E3DA] px-3 py-2"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-[#20211F]">Style Name</span>
                <input
                  type="text"
                  required
                  placeholder="Modern Textured Quiff"
                  value={newStyle.name}
                  onChange={(e) => setNewStyle({ ...newStyle, name: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#E7E3DA] px-3 py-2"
                />
              </label>
            </div>
            <label className="block">
              <span className="font-semibold text-[#20211F]">Description</span>
              <textarea
                rows={2}
                required
                minLength={10}
                value={newStyle.description}
                onChange={(e) => setNewStyle({ ...newStyle, description: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#E7E3DA] px-3 py-2"
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="font-semibold text-[#20211F]">Top Style</span>
                <input
                  type="text"
                  required
                  value={newStyle.topStyle}
                  onChange={(e) => setNewStyle({ ...newStyle, topStyle: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#E7E3DA] px-3 py-2"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-[#20211F]">Top Length</span>
                <input
                  type="text"
                  required
                  value={newStyle.topLength}
                  onChange={(e) => setNewStyle({ ...newStyle, topLength: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#E7E3DA] px-3 py-2"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-[#20211F]">Side Style</span>
                <input
                  type="text"
                  required
                  value={newStyle.sideStyle}
                  onChange={(e) => setNewStyle({ ...newStyle, sideStyle: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#E7E3DA] px-3 py-2"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-[#20211F]">Fade Type</span>
                <input
                  type="text"
                  required
                  value={newStyle.fadeType}
                  onChange={(e) => setNewStyle({ ...newStyle, fadeType: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#E7E3DA] px-3 py-2"
                />
              </label>
            </div>
            <label className="block">
              <span className="font-semibold text-[#20211F]">Back Style</span>
              <input
                type="text"
                required
                value={newStyle.backStyle}
                onChange={(e) => setNewStyle({ ...newStyle, backStyle: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#E7E3DA] px-3 py-2"
              />
            </label>
            <label className="block">
              <span className="font-semibold text-[#20211F]">Styling Instructions</span>
              <textarea
                rows={2}
                required
                minLength={5}
                value={newStyle.stylingInstructions}
                onChange={(e) => setNewStyle({ ...newStyle, stylingInstructions: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#E7E3DA] px-3 py-2"
              />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddStyle(false)}
                className="rounded-full border border-[#E7E3DA] px-4 py-2 font-semibold text-[#20211F]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-[#242521] px-5 py-2 font-semibold text-white"
              >
                {saving ? "Creating..." : "Create Style"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
