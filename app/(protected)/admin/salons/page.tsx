"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Archive,
  BadgeCheck,
  CheckCircle2,
  ExternalLink,
  Globe,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Star,
  Trash2,
  X,
} from "lucide-react";
import {
  SALON_CITIES,
  type SalonBookingType,
  type SalonCategory,
  type SalonCity,
  type SalonPriceTier,
  type SalonStatus,
} from "@/models/SalonPartner";

interface AdminSalonRow {
  id: string;
  slug: string;
  name: string;
  city: SalonCity;
  area: string;
  address: string;
  category: SalonCategory;
  bookingType: SalonBookingType;
  bookingUrl: string;
  websiteUrl: string | null;
  whatsappNumber: string | null;
  googleMapsUrl: string | null;
  priceTier: SalonPriceTier;
  startingPricePkr: number | null;
  specialties: string[];
  description: string;
  isVerified: boolean;
  isFeatured: boolean;
  status: SalonStatus;
  outboundClicks: number;
  submittedByEmail: string | null;
  lastVerifiedAt: string | null;
}

interface LinkCheckItem {
  id: string;
  name: string;
  ok: boolean;
  statusCode: number;
  latencyMs: number;
  error?: string;
}

export default function AdminSalonsPage() {
  const [salons, setSalons] = useState<AdminSalonRow[]>([]);
  const [summary, setSummary] = useState({ approved: 0, pending: 0, archived: 0, totalClicks: 0 });
  const [statusFilter, setStatusFilter] = useState<"all" | SalonStatus>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const [verifyingLinks, setVerifyingLinks] = useState(false);
  const [linkResults, setLinkResults] = useState<Record<string, LinkCheckItem>>({});

  const [addOpen, setAddOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    name: "",
    city: "Lahore" as SalonCity,
    area: "",
    address: "",
    category: "mens" as SalonCategory,
    bookingType: "direct_web" as SalonBookingType,
    bookingUrl: "",
    whatsappNumber: "",
    priceTier: "mid" as SalonPriceTier,
    startingPricePkr: "2000",
    specialties: "Fade & Taper, Beard Sculpting",
    description: "",
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "all") params.set("status", statusFilter);
      const res = await fetch(`/api/admin/salons?${params.toString()}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load Pakistan salons.");
      setSalons(data.salons || []);
      if (data.summary) setSummary(data.summary);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load salons.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    load();
    const onRefresh = () => load();
    window.addEventListener("stylesense:admin-refresh", onRefresh);
    return () => window.removeEventListener("stylesense:admin-refresh", onRefresh);
  }, [load]);

  async function patchSalon(id: string, body: Record<string, unknown>, successMsg: string) {
    setBusyId(id);
    setError("");
    setNotice("");
    try {
      const res = await fetch(`/api/admin/salons/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed.");
      setNotice(successMsg);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setBusyId(null);
    }
  }

  async function deleteSalon(id: string, name: string) {
    setBusyId(id);
    setError("");
    setNotice("");
    try {
      const res = await fetch(`/api/admin/salons/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Delete failed.");
      setNotice(`Permanently removed "${name}".`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleVerifyLinks() {
    setVerifyingLinks(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/admin/salons/verify-links", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Link verification failed.");
      const map: Record<string, LinkCheckItem> = {};
      for (const item of (data.results || []) as LinkCheckItem[]) {
        map[item.id] = item;
      }
      setLinkResults(map);
      setNotice(
        `Verified ${data.total} approved salon URLs: ${data.healthyCount} healthy, ${data.failedCount} failed.`
      );
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Link verification failed.");
    } finally {
      setVerifyingLinks(false);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError("");
    try {
      const res = await fetch("/api/admin/salons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          city: form.city,
          area: form.area,
          address: form.address,
          category: form.category,
          bookingType: form.bookingType,
          bookingUrl: form.bookingUrl,
          whatsappNumber: form.whatsappNumber || undefined,
          priceTier: form.priceTier,
          startingPricePkr: form.startingPricePkr ? Number(form.startingPricePkr) : undefined,
          specialties: form.specialties
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          description: form.description || undefined,
          status: "approved",
          isVerified: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create salon.");
      setAddOpen(false);
      setNotice(`Added "${form.name}" (${form.city}) to the live Pakistan Salon Directory.`);
      setForm({
        name: "",
        city: "Lahore",
        area: "",
        address: "",
        category: "mens",
        bookingType: "direct_web",
        bookingUrl: "",
        whatsappNumber: "",
        priceTier: "mid",
        startingPricePkr: "2000",
        specialties: "Fade & Taper, Beard Sculpting",
        description: "",
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Creation failed.");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header & Summary */}
      <div className="rounded-3xl border border-[#E7E3DA] bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-[#565C4B]" aria-hidden="true" />
              <h2 className="font-display text-2xl font-semibold text-[#20211F]">
                Pakistan Salons &amp; Booking Partners CMS
              </h2>
            </div>
            <p className="mt-1 text-xs text-[#5F5E57]">
              Approve partner applications, verify live booking URLs, and monitor anonymized referral clicks.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={verifyingLinks}
              onClick={handleVerifyLinks}
              data-testid="admin-verify-salon-links"
              className="inline-flex items-center gap-2 rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-4 py-2 text-xs font-semibold text-[#20211F] transition hover:border-[#B69A70] disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-[#565C4B] ${verifyingLinks ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              {verifyingLinks ? "Checking URLs..." : "Verify Live Links"}
            </button>
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#242521] px-4 py-2 text-xs font-semibold text-white hover:bg-[#32342E]"
            >
              <Plus className="h-3.5 w-3.5 text-[#D7BE96]" aria-hidden="true" />
              Add Salon Partner
            </button>
          </div>
        </div>

        {/* Metrics Strip */}
        <div className="mt-5 grid gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-[#E7E3DA] bg-[#FCFBF8] p-4">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#5F5E57]">
              Approved Salons
            </p>
            <p className="font-display mt-1 text-2xl font-semibold text-[#20211F]">
              {summary.approved}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E7E3DA] bg-[#FCFBF8] p-4">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#5F5E57]">
              Pending Applications
            </p>
            <p className="font-display mt-1 text-2xl font-semibold text-[#8C6A2E]">
              {summary.pending}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E7E3DA] bg-[#FCFBF8] p-4">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#5F5E57]">
              Archived Listings
            </p>
            <p className="font-display mt-1 text-2xl font-semibold text-[#5F5E57]">
              {summary.archived}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E7E3DA] bg-[#FCFBF8] p-4">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#5F5E57]">
              Total Booking Clicks
            </p>
            <p className="font-display mt-1 text-2xl font-semibold text-[#20211F]">
              {summary.totalClicks}
            </p>
          </div>
        </div>

        {/* Status Filter Pills */}
        <div className="mt-4 flex flex-wrap gap-2">
          {(["all", "pending", "approved", "archived"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                statusFilter === st
                  ? "bg-[#242521] text-white"
                  : "border border-[#E7E3DA] bg-[#FCFBF8] text-[#5F5E57] hover:text-[#20211F]"
              }`}
            >
              {st === "all" ? "All Listings" : st}
            </button>
          ))}
        </div>

        {notice && (
          <p
            role="status"
            className="mt-4 rounded-xl border border-[#737A66]/35 bg-[#737A66]/10 px-4 py-2.5 text-xs font-medium text-[#20211F]"
          >
            {notice}
          </p>
        )}
        {error && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700"
          >
            {error}
          </p>
        )}
      </div>

      {/* Salons Table */}
      <div className="overflow-hidden rounded-3xl border border-[#E7E3DA] bg-white shadow-xs">
        {loading ? (
          <div className="flex min-h-[25vh] items-center justify-center gap-2 text-sm text-[#5F5E57]">
            <Loader2 className="h-5 w-5 animate-spin text-[#565C4B]" aria-hidden="true" />
            Loading Pakistan salons...
          </div>
        ) : salons.length === 0 ? (
          <p className="p-8 text-center text-xs text-[#5F5E57]">
            No salons match this filter.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-xs">
              <thead className="border-b border-[#E7E3DA] bg-[#FCFBF8] text-[10px] font-semibold uppercase tracking-wider text-[#5F5E57]">
                <tr>
                  <th className="px-4 py-3">Salon &amp; City</th>
                  <th className="px-4 py-3">Booking Type &amp; URL</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Clicks</th>
                  <th className="px-4 py-3 text-right">Governance Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E3DA]">
                {salons.map((s) => {
                  const linkCheck = linkResults[s.id];
                  const isBusy = busyId === s.id;
                  return (
                    <tr key={s.id} data-salon-row={s.slug}>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-[#20211F]">{s.name}</p>
                        <p className="text-[11px] text-[#5F5E57]">
                          {s.city} · {s.area} · <span className="capitalize">{s.category}</span>
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#F7F5F0] px-2 py-0.5 text-[10px] font-semibold text-[#565C4B]">
                          <Globe className="h-3 w-3" aria-hidden="true" />
                          {s.bookingType}
                        </span>
                        <div className="mt-1 flex items-center gap-2">
                          <a
                            href={s.bookingUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex max-w-[240px] items-center gap-1 truncate font-mono text-[10px] text-[#5F5E57] underline"
                          >
                            {s.bookingUrl}
                            <ExternalLink className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                          </a>
                          {linkCheck && (
                            <span
                              className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
                                linkCheck.ok
                                  ? "bg-emerald-500/15 text-emerald-700"
                                  : "bg-red-500/15 text-red-700"
                              }`}
                            >
                              {linkCheck.ok
                                ? `HTTP ${linkCheck.statusCode} · ${linkCheck.latencyMs}ms`
                                : `FAIL (${linkCheck.statusCode || "ERR"})`}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                            s.status === "approved"
                              ? "bg-emerald-500/15 text-emerald-700"
                              : s.status === "pending"
                              ? "bg-amber-500/20 text-amber-800"
                              : "bg-[#E7E3DA] text-[#5F5E57]"
                          }`}
                        >
                          {s.status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-mono font-semibold text-[#20211F]">
                        {s.outboundClicks}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          {s.status !== "approved" && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                patchSalon(
                                  s.id,
                                  { status: "approved", isVerified: true },
                                  `Approved "${s.name}" for live directory.`
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-800"
                            >
                              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                              Approve
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              patchSalon(
                                s.id,
                                { isVerified: !s.isVerified },
                                `Toggled verified badge for "${s.name}".`
                              )
                            }
                            title="Toggle Verified Badge"
                            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold ${
                              s.isVerified
                                ? "border-emerald-600/40 bg-emerald-500/10 text-emerald-700"
                                : "border-[#E7E3DA] text-[#5F5E57]"
                            }`}
                          >
                            <BadgeCheck className="h-3 w-3" aria-hidden="true" />
                            Verified
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              patchSalon(
                                s.id,
                                { isFeatured: !s.isFeatured },
                                `Toggled featured status for "${s.name}".`
                              )
                            }
                            title="Toggle Featured"
                            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold ${
                              s.isFeatured
                                ? "border-[#B69A70] bg-[#B69A70]/15 text-[#7A6136]"
                                : "border-[#E7E3DA] text-[#5F5E57]"
                            }`}
                          >
                            <Star className="h-3 w-3" aria-hidden="true" />
                            Featured
                          </button>
                          {s.status !== "archived" && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                patchSalon(
                                  s.id,
                                  { status: "archived" },
                                  `Archived "${s.name}".`
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-[#E7E3DA] px-2 py-1 text-[11px] font-semibold text-[#5F5E57] hover:border-red-300 hover:text-red-700"
                            >
                              <Archive className="h-3 w-3" aria-hidden="true" />
                              Archive
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => deleteSalon(s.id, s.name)}
                            aria-label={`Delete ${s.name}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-100"
                          >
                            <Trash2 className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Salon Modal */}
      {addOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#181917]/75 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#E7E3DA] bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E7E3DA] pb-3">
              <h3 className="font-display text-xl font-semibold text-[#20211F]">
                Add Verified Pakistan Salon Partner
              </h3>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="rounded-full p-1.5 text-[#5F5E57] hover:bg-[#F7F5F0]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="mt-4 space-y-3 text-xs">
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  required
                  placeholder="Salon Name *"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-[#20211F]"
                />
                <select
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value as SalonCity })}
                  className="rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-[#20211F]"
                >
                  {SALON_CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  required
                  placeholder="Area (e.g., Gulberg, DHA) *"
                  value={form.area}
                  onChange={(e) => setForm({ ...form, area: e.target.value })}
                  className="rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-[#20211F]"
                />
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value as SalonCategory })}
                  className="rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-[#20211F]"
                >
                  <option value="mens">Men&apos;s</option>
                  <option value="womens">Women&apos;s</option>
                  <option value="unisex">Unisex</option>
                </select>
              </div>
              <input
                required
                placeholder="Street Address *"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-[#20211F]"
              />
              <input
                required
                type="url"
                placeholder="https://official-booking-url *"
                value={form.bookingUrl}
                onChange={(e) => setForm({ ...form, bookingUrl: e.target.value })}
                className="w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-[#20211F]"
              />
              <input
                required
                placeholder="Specialties (comma-separated)"
                value={form.specialties}
                onChange={(e) => setForm({ ...form, specialties: e.target.value })}
                className="w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-[#20211F]"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddOpen(false)}
                  className="rounded-xl border border-[#E7E3DA] px-4 py-2 font-semibold text-[#20211F]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="rounded-xl bg-[#242521] px-5 py-2 font-semibold text-white hover:bg-[#32342E]"
                >
                  {creating ? "Adding..." : "Create Approved Salon"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
