"use client";

import { useEffect, useState } from "react";
import { signOut } from "next-auth/react";
import { Loader2, CheckCircle2, AlertTriangle, Trash2 } from "lucide-react";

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
      <div className="flex min-h-[40vh] items-center justify-center gap-2 text-sm text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-teal-600" />
        Loading profile settings...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Profile &amp; Styling Preferences</h1>
        <p className="mt-1 text-sm text-slate-600">
          Personalize your default grooming category, maintenance effort, and privacy controls.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="name" className="block text-xs font-semibold text-slate-700">
              Full Name
            </label>
            <input
              id="name"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="email" className="block text-xs font-semibold text-slate-700">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              disabled
              value={email}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-sm text-slate-500"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="category" className="block text-xs font-semibold text-slate-700">
              Grooming Category
            </label>
            <select
              id="category"
              value={groomingCategory}
              onChange={(e) => setGroomingCategory(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
            >
              <option value="men_hair_beard">Men&apos;s Hair &amp; Beard</option>
              <option value="women_hair">Women&apos;s Hairstyles</option>
            </select>
          </div>

          <div>
            <label htmlFor="maintenance" className="block text-xs font-semibold text-slate-700">
              Daily Maintenance Level
            </label>
            <select
              id="maintenance"
              value={maintenanceLevel}
              onChange={(e) => setMaintenanceLevel(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
            >
              <option value="low">Low (&lt; 5 min/day)</option>
              <option value="medium">Medium (5–10 min/day)</option>
              <option value="high">High (Styled / Blow-dry)</option>
            </select>
          </div>

          <div>
            <label htmlFor="vibe" className="block text-xs font-semibold text-slate-700">
              Style Vibe
            </label>
            <select
              id="vibe"
              value={styleVibe}
              onChange={(e) => setStyleVibe(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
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
              <label htmlFor="beardPref" className="block text-xs font-semibold text-slate-700">
                Beard Preference
              </label>
              <select
                id="beardPref"
                value={beardPreference}
                onChange={(e) => setBeardPreference(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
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

        <div className="rounded-xl bg-slate-50 px-4 py-3 text-xs text-slate-600">
          Photo Processing Consent:{" "}
          <strong className="text-slate-900">
            {photoConsentAccepted ? "Accepted" : "Not yet accepted (requested at upload)"}
          </strong>
        </div>

        {message && (
          <div className="flex items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-3.5 py-2 text-xs font-medium text-teal-800">
            <CheckCircle2 className="h-4 w-4" />
            {message}
          </div>
        )}
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </form>

      {/* Privacy & Consent Withdrawal */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-bold text-slate-900">Privacy &amp; Consent Withdrawal</h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-600">
          Withdrawing consent immediately stops future photo processing and external generative
          preview requests on existing sessions. By default, withdrawing consent does{" "}
          <strong>not</strong> erase previously stored photos unless you check the deletion box
          below.
        </p>

        <label className="mt-3 flex items-start gap-2.5 text-xs text-slate-700">
          <input
            type="checkbox"
            checked={deleteStoredOnWithdraw}
            onChange={(e) => setDeleteStoredOnWithdraw(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-600"
          />
          <span>
            Also delete all previously stored photographs and try-on previews from Cloudinary.
          </span>
        </label>

        <button
          type="button"
          disabled={withdrawing}
          onClick={handleWithdrawConsent}
          className="mt-4 inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-60"
        >
          {withdrawing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          {withdrawing ? "Updating Consent..." : "Withdraw Processing Consent"}
        </button>
      </div>

      {/* Danger Zone: Account Deletion */}
      <div className="rounded-2xl border border-red-200 bg-white p-6">
        <div className="flex items-center gap-2 text-red-700">
          <AlertTriangle className="h-5 w-5" />
          <h2 className="text-base font-bold">Danger Zone — Permanent Account Deletion</h2>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-slate-600">
          Deleting your account permanently removes your profile, preferences, analysis history,
          saved styles, feedback, and all uploaded photographs from MongoDB and Cloudinary. This
          action cannot be undone.
        </p>

        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="mt-4 inline-flex items-center gap-2 rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
          >
            <Trash2 className="h-4 w-4" />
            Delete My Account
          </button>
        ) : (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={deleting}
              onClick={handleDeleteAccount}
              className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
            >
              {deleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {deleting ? "Deleting Everything..." : "Yes, Permanently Delete Account"}
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
