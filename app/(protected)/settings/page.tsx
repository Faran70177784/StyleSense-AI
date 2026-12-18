"use client";

import { useEffect, useState } from "react";
import { signOut } from "next-auth/react";
import { AlertTriangle, CheckCircle2, Loader2, ShieldCheck, Trash2 } from "lucide-react";

export default function SettingsPage() {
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
          Personalize your default grooming category, maintenance effort, and privacy controls.
        </p>
      </div>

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
