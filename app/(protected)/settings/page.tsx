"use client";

import { useEffect, useState } from "react";
import { signOut } from "next-auth/react";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Monitor,
  Moon,
  Palette,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
} from "lucide-react";
import { useTheme, type ThemePreference } from "@/components/providers/ThemeProvider";

export default function SettingsPage() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const [deleteStoredOnWithdraw, setDeleteStoredOnWithdraw] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [photoConsentAccepted, setPhotoConsentAccepted] = useState(false);
  const [groomingCategory, setGroomingCategory] = useState("men_hair_beard");
  const [genderFocus, setGenderFocus] = useState<"mens" | "womens" | "all">("mens");
  const [maintenanceLevel, setMaintenanceLevel] = useState("medium");
  const [styleVibe, setStyleVibe] = useState("modern");
  const [beardPreference, setBeardPreference] = useState("open");

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/profile");
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not load profile.");
        const p = data.profile;
        setName(p.name);
        setEmail(p.email);
        setPhotoConsentAccepted(Boolean(p.photoConsentAccepted));
        setGroomingCategory(p.preferences.groomingCategory);
        setGenderFocus(
          p.preferences.genderFocus ||
            (p.preferences.groomingCategory === "women_hair" ? "womens" : "mens")
        );
        setMaintenanceLevel(p.preferences.maintenanceLevel);
        setStyleVibe(p.preferences.styleVibe);
        setBeardPreference(p.preferences.beardPreference);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load settings.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          preferences: {
            groomingCategory,
            genderFocus,
            maintenanceLevel,
            styleVibe,
            beardPreference,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to save settings.");
      setMessage("Profile and styling preferences updated.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  }

  async function handleWithdrawConsent() {
    setWithdrawing(true);
    setMessage("");
    setError("");
    try {
      const qs = deleteStoredOnWithdraw ? "?deleteStoredPhotos=true" : "";
      const res = await fetch(`/api/consent${qs}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to withdraw consent.");
      setPhotoConsentAccepted(false);
      if (deleteStoredOnWithdraw) {
        setMessage(
          data.allRemoteAssetsDeleted === false
            ? "Consent withdrawn. Stored photo references were removed; remaining remote assets are queued for automatic retry."
            : "Consent withdrawn and previously stored photographs were deleted."
        );
      } else {
        setMessage(
          "Processing and external preview consent withdrawn. Previously stored photos remain in History unless you delete them."
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Consent withdrawal failed.");
    } finally {
      setWithdrawing(false);
    }
  }

  async function handleDeleteAccount() {
    setDeleting(true);
    setError("");
    try {
      const res = await fetch("/api/profile", { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Unable to delete account.");
      }
      await signOut({ callbackUrl: "/" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Account deletion failed.");
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center gap-2 text-sm text-[#5F5E57]">
        <Loader2 className="h-5 w-5 animate-spin text-[#737A66]" aria-hidden="true" />
        Loading profile settings...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5F5E57]">
          Account &amp; Governance
        </p>
        <h1 className="font-display mt-1 text-3xl font-semibold text-[#20211F]">
          Profile &amp; Styling Preferences
        </h1>
        <p className="mt-1 text-sm text-[#5F5E57]">
          Personalize your appearance theme, default grooming category, maintenance effort, and
          privacy controls.
        </p>
      </div>

      {/* Appearance (Light / Dark / System) */}
      <section
        aria-labelledby="appearance-heading"
        className="rounded-3xl border border-[#E7E3DA] bg-white p-6 shadow-xs sm:p-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Palette className="h-5 w-5 text-[#565C4B]" aria-hidden="true" />
            <h2 id="appearance-heading" className="font-display text-xl font-semibold text-[#20211F]">
              Appearance
            </h2>
          </div>
          <span className="rounded-full bg-[#F7F5F0] px-3 py-1 text-[11px] font-semibold text-[#5F5E57]">
            Active: <strong className="capitalize text-[#20211F]">{resolvedTheme}</strong>
          </span>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-[#5F5E57]">
          Choose how StyleSense AI looks on this device. Your preference persists across reloads
          without any flash.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Theme preference">
          {(
            [
              {
                value: "light" as ThemePreference,
                label: "Light",
                hint: "Warm ivory editorial",
                icon: Sun,
                swatchBg: "#F7F5F0",
                swatchCard: "#FFFFFF",
                swatchAccent: "#242521",
              },
              {
                value: "dark" as ThemePreference,
                label: "Dark",
                hint: "Deep obsidian studio",
                icon: Moon,
                swatchBg: "#121311",
                swatchCard: "#1B1C19",
                swatchAccent: "#D7BE96",
              },
              {
                value: "system" as ThemePreference,
                label: "System",
                hint: "Match OS setting",
                icon: Monitor,
                swatchBg: "linear-gradient(135deg, #F7F5F0 50%, #121311 50%)",
                swatchCard: "#2A2C27",
                swatchAccent: "#B69A70",
              },
            ] as const
          ).map((opt) => {
            const Icon = opt.icon;
            const active = theme === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={active}
                data-theme-option={opt.value}
                onClick={() => setTheme(opt.value)}
                className={`flex flex-col rounded-2xl border p-3.5 text-left transition ${
                  active
                    ? "border-[#B69A70] bg-[#FCFBF8] ring-2 ring-[#B69A70]/45"
                    : "border-[#E7E3DA] bg-[#FCFBF8] hover:border-[#B69A70]/70"
                }`}
              >
                <div
                  className="mb-3 flex h-12 w-full items-end justify-between rounded-xl border border-[#32342E]/20 p-2"
                  style={{ background: opt.swatchBg }}
                >
                  <span
                    className="h-2.5 w-12 rounded-full"
                    style={{ backgroundColor: opt.swatchCard }}
                  />
                  <span
                    className="h-3 w-5 rounded-full"
                    style={{ backgroundColor: opt.swatchAccent }}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#20211F]">
                    <Icon className="h-3.5 w-3.5 text-[#565C4B]" aria-hidden="true" />
                    {opt.label}
                  </span>
                  {active && (
                    <CheckCircle2 className="h-4 w-4 text-[#565C4B]" aria-hidden="true" />
                  )}
                </div>
                <span className="mt-0.5 text-[11px] text-[#5F5E57]">{opt.hint}</span>
              </button>
            );
          })}
        </div>
      </section>

      <form
        onSubmit={handleSave}
        className="space-y-5 rounded-3xl border border-[#E7E3DA] bg-white p-6 shadow-xs sm:p-8"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="name" className="block text-xs font-semibold text-[#20211F]">
              Full Name
            </label>
            <input
              id="name"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3.5 py-2.5 text-sm text-[#20211F] focus:border-[#737A66] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="email" className="block text-xs font-semibold text-[#20211F]">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              disabled
              value={email}
              className="mt-1.5 w-full rounded-xl border border-[#E7E3DA] bg-[#F7F5F0] px-3.5 py-2.5 text-sm text-[#5F5E57]"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="category" className="block text-xs font-semibold text-[#20211F]">
              Catalogue Focus (Unisex Support)
            </label>
            <select
              id="category"
              value={genderFocus}
              onChange={(e) => {
                const next = e.target.value as "mens" | "womens" | "all";
                setGenderFocus(next);
                setGroomingCategory(next === "womens" ? "women_hair" : "men_hair_beard");
              }}
              className="mt-1.5 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3.5 py-2.5 text-sm text-[#20211F] focus:border-[#737A66] focus:bg-white focus:outline-none"
            >
              <option value="mens">Men&apos;s Hair &amp; Beard</option>
              <option value="womens">Women&apos;s Hairstyles</option>
              <option value="all">All / Unisex Cuts</option>
            </select>
          </div>

          <div>
            <label htmlFor="maintenance" className="block text-xs font-semibold text-[#20211F]">
              Daily Maintenance Level
            </label>
            <select
              id="maintenance"
              value={maintenanceLevel}
              onChange={(e) => setMaintenanceLevel(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3.5 py-2.5 text-sm text-[#20211F] focus:border-[#737A66] focus:bg-white focus:outline-none"
            >
              <option value="low">Low (&lt; 5 min/day)</option>
              <option value="medium">Medium (5–10 min/day)</option>
              <option value="high">High (Styled / Blow-dry)</option>
            </select>
          </div>

          <div>
            <label htmlFor="vibe" className="block text-xs font-semibold text-[#20211F]">
              Style Vibe
            </label>
            <select
              id="vibe"
              value={styleVibe}
              onChange={(e) => setStyleVibe(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3.5 py-2.5 text-sm text-[#20211F] focus:border-[#737A66] focus:bg-white focus:outline-none"
            >
              <option value="modern">Modern</option>
              <option value="classic">Classic</option>
              <option value="professional">Professional</option>
              <option value="casual">Casual</option>
              <option value="bold">Bold</option>
            </select>
          </div>

          {groomingCategory === "men_hair_beard" && (
            <div>
              <label htmlFor="beardPref" className="block text-xs font-semibold text-[#20211F]">
                Beard Preference
              </label>
              <select
                id="beardPref"
                value={beardPreference}
                onChange={(e) => setBeardPreference(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3.5 py-2.5 text-sm text-[#20211F] focus:border-[#737A66] focus:bg-white focus:outline-none"
              >
                <option value="open">Open to recommendations</option>
                <option value="none">Clean-shaven</option>
                <option value="stubble">Light / Heavy Stubble</option>
                <option value="short">Short Boxed / Corporate</option>
                <option value="medium">Medium Beard</option>
                <option value="full">Full Groomed Beard</option>
              </select>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 rounded-2xl border border-[#E7E3DA] bg-[#F7F5F0]/70 px-4 py-3 text-xs text-[#5F5E57]">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#737A66]" aria-hidden="true" />
          <span>
            Photo Processing Consent:{" "}
            <strong className="text-[#20211F]">
              {photoConsentAccepted ? "Accepted" : "Not yet accepted (requested per session)"}
            </strong>
          </span>
        </div>

        {message && (
          <div className="flex items-center gap-2 rounded-xl border border-[#737A66]/30 bg-[#737A66]/10 px-3.5 py-2.5 text-xs font-medium text-[#20211F]">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#737A66]" aria-hidden="true" />
            {message}
          </div>
        )}
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
          >
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-full bg-[#242521] px-6 py-2.5 text-sm font-semibold text-[#F7F5F0] hover:bg-[#2F312B] disabled:opacity-60"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </form>

      {/* Privacy & Consent Withdrawal */}
      <div
        id="privacy-controls"
        className="rounded-3xl border border-[#E7E3DA] bg-white p-6 shadow-xs sm:p-8"
      >
        <h2 className="font-display text-xl font-semibold text-[#20211F]">
          Privacy &amp; Consent Withdrawal
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-[#5F5E57]">
          Withdrawing consent immediately stops future photo processing and external generative
          preview requests on existing sessions. By default, withdrawing consent does{" "}
          <strong className="text-[#20211F]">not</strong> erase previously stored photos unless you
          check the deletion box below.
        </p>

        <label className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] p-3 text-xs text-[#20211F]">
          <input
            type="checkbox"
            checked={deleteStoredOnWithdraw}
            onChange={(e) => setDeleteStoredOnWithdraw(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-[#E7E3DA] accent-[#242521]"
          />
          <span>
            Also delete all previously stored photographs and try-on previews from Cloudinary.
          </span>
        </label>

        <button
          type="button"
          disabled={withdrawing}
          onClick={handleWithdrawConsent}
          className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#E7E3DA] bg-[#F7F5F0] px-5 py-2.5 text-xs font-semibold text-[#20211F] transition-colors hover:border-[#B69A70] disabled:opacity-60"
        >
          {withdrawing && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
          {withdrawing ? "Updating Consent..." : "Withdraw Processing Consent"}
        </button>
      </div>

      {/* About StyleSense AI — Creator Attribution */}
      <section
        aria-labelledby="about-stylesense-heading"
        className="rounded-3xl border border-[#E7E3DA] bg-white p-6 shadow-xs sm:p-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#B69A70]/40 bg-[#242521] text-[#B69A70]">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="about-stylesense-heading"
                className="font-display text-xl font-semibold text-[#20211F]"
              >
                About StyleSense AI
              </h2>
              <p className="text-[11px] font-medium text-[#5F5E57]">
                Your Face. Your Style. Your Confidence.
              </p>
            </div>
          </div>
          <span className="rounded-full border border-[#B69A70]/40 bg-[#FCFBF8] px-3 py-1 font-mono text-[11px] font-semibold text-[#6C5839]">
            Release v4.5-final
          </span>
        </div>

        <dl className="mt-4 grid gap-3 rounded-2xl border border-[#E7E3DA] bg-[#FCFBF8] p-4 text-xs sm:grid-cols-2">
          <div>
            <dt className="font-semibold uppercase tracking-wider text-[10px] text-[#5F5E57]">
              Creator &amp; Lead Engineer
            </dt>
            <dd className="mt-0.5 font-semibold text-[#20211F]">Syed Faran Ali</dd>
          </div>
          <div>
            <dt className="font-semibold uppercase tracking-wider text-[10px] text-[#5F5E57]">
              Institution
            </dt>
            <dd className="mt-0.5 font-medium text-[#20211F]">
              Department of Intelligent Systems, The University of Lahore
            </dd>
          </div>
        </dl>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[#5F5E57]">
            Built with Next.js 15, MongoDB Atlas, MediaPipe Vision, and Cloudflare Workers AI.
          </p>
          <a
            href="https://github.com/Faran70177784/StyleSense-AI"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E3DA] bg-[#FCFBF8] px-4 py-2 text-xs font-semibold text-[#20211F] transition hover:border-[#B69A70]"
          >
            GitHub Repository
            <ExternalLink className="h-3.5 w-3.5 text-[#565C4B]" aria-hidden="true" />
          </a>
        </div>
      </section>

      {/* Danger Zone: Account Deletion */}
      <div className="rounded-3xl border border-red-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex items-center gap-2 text-red-700">
          <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          <h2 className="font-display text-xl font-semibold">
            Danger Zone — Permanent Account Deletion
          </h2>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-[#5F5E57]">
          Deleting your account permanently removes your profile, preferences, analysis history,
          saved styles, Barber Cards, feedback, and uploaded photographs from MongoDB and Cloudinary.
          This action cannot be undone.
        </p>

        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="mt-4 inline-flex items-center gap-2 rounded-full border border-red-300 bg-red-50 px-5 py-2.5 text-xs font-semibold text-red-700 hover:bg-red-100"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Delete My Account
          </button>
        ) : (
          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={deleting}
              onClick={handleDeleteAccount}
              className="inline-flex items-center gap-2 rounded-full bg-red-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
            >
              {deleting && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
              {deleting ? "Deleting Everything..." : "Yes, Permanently Delete Account"}
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="rounded-full border border-[#E7E3DA] px-4 py-2.5 text-xs font-semibold text-[#20211F] hover:bg-[#F7F5F0]"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
