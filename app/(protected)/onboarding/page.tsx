"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, SkipForward, Sparkles } from "lucide-react";

export default function OnboardingPage() {
  const router = useRouter();
  const [groomingCategory, setGroomingCategory] = useState<"men_hair_beard" | "women_hair">(
    "men_hair_beard"
  );
  const [genderFocus, setGenderFocus] = useState<"mens" | "womens" | "all">("mens");
  const [preferredLength, setPreferredLength] = useState<"short" | "medium" | "long" | "open">(
    "open"
  );
  const [hairTexture, setHairTexture] = useState<
    "straight" | "wavy" | "curly" | "coily" | "unknown"
  >("unknown");
  const [hairDensity, setHairDensity] = useState<"thin" | "medium" | "thick" | "unknown">(
    "unknown"
  );
  const [maintenanceLevel, setMaintenanceLevel] = useState<"low" | "medium" | "high">("medium");
  const [styleVibe, setStyleVibe] = useState<
    "classic" | "modern" | "casual" | "bold" | "professional"
  >("modern");
  const [beardPreference, setBeardPreference] = useState<
    "none" | "stubble" | "short" | "medium" | "full" | "open"
  >("open");
  const [desiredOutcome, setDesiredOutcome] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function savePreferences(skipped = false) {
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          preferences: {
            groomingCategory,
            genderFocus,
            preferredLength,
            hairTexture,
            hairDensity,
            maintenanceLevel,
            styleVibe,
            beardPreference: groomingCategory === "women_hair" ? "none" : beardPreference,
            desiredOutcome: skipped ? "" : desiredOutcome.trim(),
            onboardingCompleted: true,
          },
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Could not save preferences.");
      }
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save preferences.");
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E3DA] bg-white px-3 py-1 text-xs font-semibold text-[#737A66]">
            <Sparkles className="h-3.5 w-3.5 text-[#B69A70]" aria-hidden="true" />
            Personalize Your Grooming Profile
          </div>
          <h1 className="font-display mt-2 text-3xl font-semibold text-[#20211F]">
            Tell us your styling preferences
          </h1>
          <p className="mt-1 text-sm text-[#5F5E57]">
            We only collect what helps rank hairstyle and beard matches. Every optional field can
            be skipped or updated later in Settings.
          </p>
        </div>
        <button
          type="button"
          onClick={() => savePreferences(true)}
          disabled={saving}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#E7E3DA] bg-white px-3.5 py-2 text-xs font-semibold text-[#20211F] transition-colors hover:bg-[#F7F5F0]"
        >
          <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
          Skip
        </button>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          savePreferences(false);
        }}
        className="space-y-5 rounded-3xl border border-[#E7E3DA] bg-white p-6 shadow-xs sm:p-8"
      >
        <div>
          <span className="block text-xs font-semibold text-[#20211F]">
            Preferred Style Catalogue
          </span>
          <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {[
              { id: "mens" as const, cat: "men_hair_beard" as const, label: "Men's Hair & Beard" },
              { id: "womens" as const, cat: "women_hair" as const, label: "Women's Hairstyles" },
              { id: "all" as const, cat: "men_hair_beard" as const, label: "All / Unisex Cuts" },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={genderFocus === opt.id}
                onClick={() => {
                  setGenderFocus(opt.id);
                  setGroomingCategory(opt.cat);
                }}
                className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                  genderFocus === opt.id
                    ? "border-[#242521] bg-[#242521] text-[#F7F5F0]"
                    : "border-[#E7E3DA] bg-[#FCFBF8] text-[#5F5E57] hover:border-[#B69A70] hover:text-[#20211F]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="ob-length" className="block text-xs font-semibold text-[#20211F]">
              Preferred Hair Length (optional)
            </label>
            <select
              id="ob-length"
              value={preferredLength}
              onChange={(e) =>
                setPreferredLength(e.target.value as "short" | "medium" | "long" | "open")
              }
              className="mt-1.5 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2.5 text-sm text-[#20211F] focus:border-[#737A66] focus:bg-white focus:outline-none"
            >
              <option value="open">Open to suggestions</option>
              <option value="short">Short</option>
              <option value="medium">Medium</option>
              <option value="long">Long</option>
            </select>
          </div>

          <div>
            <label htmlFor="ob-texture" className="block text-xs font-semibold text-[#20211F]">
              Hair Texture, if known (optional)
            </label>
            <select
              id="ob-texture"
              value={hairTexture}
              onChange={(e) =>
                setHairTexture(
                  e.target.value as "straight" | "wavy" | "curly" | "coily" | "unknown"
                )
              }
              className="mt-1.5 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2.5 text-sm text-[#20211F] focus:border-[#737A66] focus:bg-white focus:outline-none"
            >
              <option value="unknown">Not sure yet</option>
              <option value="straight">Straight</option>
              <option value="wavy">Wavy</option>
              <option value="curly">Curly</option>
              <option value="coily">Coily</option>
            </select>
          </div>

          <div>
            <label htmlFor="ob-density" className="block text-xs font-semibold text-[#20211F]">
              Hair Density, if known (optional)
            </label>
            <select
              id="ob-density"
              value={hairDensity}
              onChange={(e) =>
                setHairDensity(e.target.value as "thin" | "medium" | "thick" | "unknown")
              }
              className="mt-1.5 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2.5 text-sm text-[#20211F] focus:border-[#737A66] focus:bg-white focus:outline-none"
            >
              <option value="unknown">Not sure yet</option>
              <option value="thin">Fine / Thin</option>
              <option value="medium">Medium</option>
              <option value="thick">Thick / Dense</option>
            </select>
          </div>

          <div>
            <label htmlFor="ob-maint" className="block text-xs font-semibold text-[#20211F]">
              Daily Maintenance Preference
            </label>
            <select
              id="ob-maint"
              value={maintenanceLevel}
              onChange={(e) =>
                setMaintenanceLevel(e.target.value as "low" | "medium" | "high")
              }
              className="mt-1.5 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2.5 text-sm text-[#20211F] focus:border-[#737A66] focus:bg-white focus:outline-none"
            >
              <option value="low">Low (wash &amp; go, under 3 min)</option>
              <option value="medium">Medium (light product / quick blow-dry)</option>
              <option value="high">High (styled / frequent trims)</option>
            </select>
          </div>

          <div>
            <label htmlFor="ob-vibe" className="block text-xs font-semibold text-[#20211F]">
              Preferred Style Direction
            </label>
            <select
              id="ob-vibe"
              value={styleVibe}
              onChange={(e) =>
                setStyleVibe(
                  e.target.value as "classic" | "modern" | "casual" | "bold" | "professional"
                )
              }
              className="mt-1.5 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2.5 text-sm text-[#20211F] focus:border-[#737A66] focus:bg-white focus:outline-none"
            >
              <option value="modern">Modern</option>
              <option value="classic">Classic</option>
              <option value="professional">Professional / Executive</option>
              <option value="casual">Casual / Relaxed</option>
              <option value="bold">Bold / Statement</option>
            </select>
          </div>

          {groomingCategory === "men_hair_beard" && (
            <div>
              <label htmlFor="ob-beard" className="block text-xs font-semibold text-[#20211F]">
                Beard Preference
              </label>
              <select
                id="ob-beard"
                value={beardPreference}
                onChange={(e) =>
                  setBeardPreference(
                    e.target.value as "none" | "stubble" | "short" | "medium" | "full" | "open"
                  )
                }
                className="mt-1.5 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2.5 text-sm text-[#20211F] focus:border-[#737A66] focus:bg-white focus:outline-none"
              >
                <option value="open">Open to beard recommendations</option>
                <option value="none">Clean-shaven / No beard</option>
                <option value="stubble">Light or Heavy Stubble</option>
                <option value="short">Short Boxed / Trim Beard</option>
                <option value="medium">Medium Shaped Beard</option>
                <option value="full">Full Groomed Beard</option>
              </select>
            </div>
          )}
        </div>

        <div>
          <label htmlFor="ob-outcome" className="block text-xs font-semibold text-[#20211F]">
            Desired Grooming Outcome (optional)
          </label>
          <input
            id="ob-outcome"
            type="text"
            maxLength={200}
            value={desiredOutcome}
            onChange={(e) => setDesiredOutcome(e.target.value)}
            placeholder="e.g., Sharp look for job interviews, easier morning routine, or try a medium length"
            className="mt-1.5 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3.5 py-2.5 text-sm text-[#20211F] focus:border-[#737A66] focus:bg-white focus:outline-none"
          />
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
          >
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => savePreferences(true)}
            disabled={saving}
            className="rounded-full border border-[#E7E3DA] px-5 py-2.5 text-xs font-semibold text-[#20211F] hover:bg-[#F7F5F0]"
          >
            Skip for now
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-full bg-[#242521] px-6 py-2.5 text-sm font-semibold text-[#F7F5F0] hover:bg-[#2F312B] disabled:opacity-60"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            Save &amp; Continue to Dashboard
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </form>
    </div>
  );
}
