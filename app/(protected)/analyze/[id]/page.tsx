"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  ScanFace,
  Scissors,
  ArrowLeft,
  Info,
} from "lucide-react";
import { FeedbackWidget } from "@/components/ui/FeedbackWidget";

interface SessionDetail {
  session: {
    id: string;
    sourceImageUrl: string;
    status: string;
    confirmedFaceShape: string | null;
    createdAt: string;
  };
  faceAnalysis: {
    estimatedFaceShape: string;
    secondaryFaceShape?: string;
    confidence: number;
    userCorrectedFaceShape?: string;
    ratios: {
      lengthToWidth: number;
      foreheadToJaw: number;
      cheekboneToJaw: number;
      chinAngleDeg: number;
    };
  } | null;
  hairAnalysis: {
    segmentationCoverage: number;
    aiEstimates: {
      hairTexture: string;
      hairLength: string;
      hairDensity: string;
      currentColor?: string;
      beardPresence: boolean;
      beardLength: string;
      beardCoverage?: string;
      confidence: number;
      uncertaintyNote?: string;
    };
    userConfirmed?: {
      hairTexture?: string;
      hairLength?: string;
      hairDensity?: string;
      beardPresence?: boolean;
      beardLength?: string;
    };
    wasCorrectedByUser: boolean;
    modelVersion: string;
  } | null;
}

export default function AnalysisReviewPage() {
  const params = useParams<{ id: string }>();
  const sessionId = params.id;

  const [detail, setDetail] = useState<SessionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState("");

  // Editable confirmation state (User Correction Gate — defaults to "unknown" when unconfirmed)
  const [faceShape, setFaceShape] = useState("oval");
  const [hairTexture, setHairTexture] = useState("unknown");
  const [hairLength, setHairLength] = useState("unknown");
  const [hairDensity, setHairDensity] = useState("unknown");
  const [beardPresence, setBeardPresence] = useState<"unknown" | "yes" | "no">("unknown");
  const [beardLength, setBeardLength] = useState("unknown");

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/analysis/${encodeURIComponent(sessionId)}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not load analysis.");

        setDetail(data);
        const f = data.faceAnalysis;
        const h = data.hairAnalysis;

        if (f) {
          const initialShape =
            f.userCorrectedFaceShape ||
            (f.estimatedFaceShape !== "inconclusive" ? f.estimatedFaceShape : f.secondaryFaceShape) ||
            "oval";
          setFaceShape(initialShape);
        }
        if (h) {
          const confirmed = h.userConfirmed || {};
          setHairTexture(confirmed.hairTexture || h.aiEstimates.hairTexture || "unknown");
          setHairLength(confirmed.hairLength || h.aiEstimates.hairLength || "unknown");
          setHairDensity(confirmed.hairDensity || h.aiEstimates.hairDensity || "unknown");
          const bp = confirmed.beardPresence ?? h.aiEstimates.beardPresence;
          setBeardPresence(bp === true ? "yes" : bp === false ? "no" : "unknown");
          setBeardLength(confirmed.beardLength || h.aiEstimates.beardLength || "unknown");
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load analysis.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [sessionId]);

  async function handleConfirm(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedNotice("");
    setError("");

    try {
      const res = await fetch(`/api/analysis/${encodeURIComponent(sessionId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          confirmedFaceShape: faceShape,
          confirmedHair: {
            hairTexture,
            hairLength,
            hairDensity,
            beardPresence:
              beardPresence === "yes" ? true : beardPresence === "no" ? false : "unknown",
            beardLength: beardPresence === "yes" ? beardLength : beardPresence === "no" ? "none" : "unknown",
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save confirmation.");
      setSavedNotice(
        "Your confirmed face, hair, and beard profile has been saved and is ready for recommendation ranking."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-2 text-sm text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-teal-600" />
        Loading face &amp; hair analysis...
      </div>
    );
  }

  if (error && !detail) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        {error}
      </div>
    );
  }

  if (!detail) return null;

  const face = detail.faceAnalysis;
  const hair = detail.hairAnalysis;
  const faceLowConf = face ? face.confidence < 0.6 : true;
  const hairLowConf = hair ? hair.aiEstimates.confidence < 0.6 : true;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href="/analyze"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Upload Another Photo
        </Link>
        <span className="rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold capitalize text-slate-700">
          Status: {detail.session.status.replace("_", " ")}
        </span>
      </div>

      {/* Top Overview Grid */}
      <div className="grid gap-6 md:grid-cols-12">
        <div className="md:col-span-5">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-3 shadow-xs">
            {detail.session.sourceImageUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={detail.session.sourceImageUrl}
                alt="Analysed portrait"
                className="w-full rounded-xl object-cover"
              />
            ) : (
              <div className="flex h-56 flex-col items-center justify-center rounded-xl bg-slate-100 p-4 text-center text-xs text-slate-600">
                <p className="font-semibold text-slate-800">Ephemeral Analysis (Photo Not Stored)</p>
                <p className="mt-1">
                  Storage consent was not enabled, so your portrait was not uploaded to cloud
                  storage.
                </p>
              </div>
            )}
            {hair && (
              <p className="mt-2.5 text-center text-[11px] text-slate-500">
                CV Observation — Hair Region Coverage:{" "}
                <strong>{Math.round(hair.segmentationCoverage * 100)}%</strong> of frame (region
                mask only; not used to guess hair length)
              </p>
            )}
          </div>
        </div>

        {/* Face Analysis Card */}
        <div className="space-y-4 md:col-span-7">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ScanFace className="h-5 w-5 text-teal-700" />
                <h1 className="text-lg font-bold text-slate-900">Face Proportion Analysis</h1>
              </div>
              {face && (
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                    faceLowConf
                      ? "bg-amber-100 text-amber-800"
                      : "bg-teal-100 text-teal-800"
                  }`}
                >
                  {Math.round(face.confidence * 100)}% analysis quality (heuristic)
                </span>
              )}
            </div>

            {face ? (
              <>
                <div className="mt-4 flex flex-wrap items-baseline gap-3">
                  <p className="text-2xl font-extrabold capitalize text-slate-900">
                    {face.estimatedFaceShape}
                  </p>
                  {face.secondaryFaceShape && (
                    <p className="text-xs text-slate-500">
                      Secondary similarity:{" "}
                      <span className="font-semibold capitalize">{face.secondaryFaceShape}</span>
                    </p>
                  )}
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-lg bg-slate-50 p-2.5">
                    <p className="text-slate-500">Length / Width Ratio</p>
                    <p className="font-bold text-slate-900">{face.ratios.lengthToWidth}</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2.5">
                    <p className="text-slate-500">Forehead / Jaw Ratio</p>
                    <p className="font-bold text-slate-900">{face.ratios.foreheadToJaw}</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2.5">
                    <p className="text-slate-500">Cheekbone / Jaw Ratio</p>
                    <p className="font-bold text-slate-900">{face.ratios.cheekboneToJaw}</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2.5">
                    <p className="text-slate-500">Chin Taper Angle</p>
                    <p className="font-bold text-slate-900">{face.ratios.chinAngleDeg}°</p>
                  </div>
                </div>

                <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-500">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                  Geometric landmark ratios provide a structured estimate, not a universal label.
                  Hairlines, beards, and camera angles can shift ratios—confirm or adjust below.
                </p>
              </>
            ) : (
              <p className="mt-3 text-xs text-slate-500">
                No face analysis record found for this session.
              </p>
            )}
          </div>

          {/* Low Confidence / Unavailable Hair AI Notice */}
          {(faceLowConf || hairLowConf) && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <p className="font-bold">Please review &amp; confirm uncertain traits</p>
                <p className="mt-0.5">
                  {!hair
                    ? "Server-side Gemini hair/beard analysis was not available for this photo (e.g., GEMINI_API_KEY not configured or quota reached). Select your hair and beard traits manually below."
                    : hair.aiEstimates.uncertaintyNote ||
                      "Confidence is below 60% due to lighting, hair coverage, or angle. Adjust any trait below before generating recommendations."}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Human-in-the-Loop Confirmation & Correction Form */}
      <form
        onSubmit={handleConfirm}
        className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        <div className="flex items-center gap-2">
          <Scissors className="h-5 w-5 text-teal-700" />
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Confirm or Adjust Face, Hair &amp; Beard Profile
            </h2>
            <p className="text-xs text-slate-500">
              User-provided hair &amp; beard traits — not inferred from mask coverage or preferences.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="faceShape" className="block text-xs font-semibold text-slate-700">
              Confirmed Face Shape
            </label>
            <select
              id="faceShape"
              value={faceShape}
              onChange={(e) => setFaceShape(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm capitalize text-slate-900 focus:border-teal-600 focus:outline-none"
            >
              {["oval", "round", "square", "oblong", "heart", "diamond"].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="hairTexture" className="block text-xs font-semibold text-slate-700">
              Hair Texture
            </label>
            <select
              id="hairTexture"
              value={hairTexture}
              onChange={(e) => setHairTexture(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm capitalize text-slate-900 focus:border-teal-600 focus:outline-none"
            >
              <option value="unknown">Unknown / Not specified</option>
              {["straight", "wavy", "curly", "coily"].map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="hairLength" className="block text-xs font-semibold text-slate-700">
              Current Hair Length (User-Provided)
            </label>
            <select
              id="hairLength"
              value={hairLength}
              onChange={(e) => setHairLength(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm capitalize text-slate-900 focus:border-teal-600 focus:outline-none"
            >
              <option value="unknown">Unknown / Not specified</option>
              {["short", "medium", "long"].map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="hairDensity" className="block text-xs font-semibold text-slate-700">
              Hair Density (User-Provided)
            </label>
            <select
              id="hairDensity"
              value={hairDensity}
              onChange={(e) => setHairDensity(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm capitalize text-slate-900 focus:border-teal-600 focus:outline-none"
            >
              <option value="unknown">Unknown / Not specified</option>
              {["thin", "medium", "thick"].map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="beardPresence" className="block text-xs font-semibold text-slate-700">
              Beard Presence (User-Provided — Not Vision-Detected)
            </label>
            <select
              id="beardPresence"
              value={beardPresence}
              onChange={(e) => {
                const val = e.target.value as "unknown" | "yes" | "no";
                setBeardPresence(val);
                if (val === "no") setBeardLength("none");
                else if (val === "unknown") setBeardLength("unknown");
                else if (beardLength === "none" || beardLength === "unknown") setBeardLength("stubble");
              }}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
            >
              <option value="unknown">Not specified</option>
              <option value="no">No Beard / Clean-Shaven</option>
              <option value="yes">Beard / Facial Hair Present</option>
            </select>
          </div>

          <div>
            <label htmlFor="beardLength" className="block text-xs font-semibold text-slate-700">
              Current Beard Length (User-Provided)
            </label>
            <select
              id="beardLength"
              disabled={beardPresence !== "yes"}
              value={beardPresence === "yes" ? beardLength : beardPresence === "no" ? "none" : "unknown"}
              onChange={(e) => setBeardLength(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm capitalize text-slate-900 focus:border-teal-600 focus:outline-none disabled:bg-slate-100 disabled:text-slate-400"
            >
              <option value="unknown">Not specified</option>
              <option value="none">None</option>
              <option value="stubble">Stubble</option>
              <option value="short">Short</option>
              <option value="medium">Medium</option>
              <option value="full">Full</option>
            </select>
          </div>
        </div>

        {savedNotice && (
          <div className="flex items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-3.5 py-2.5 text-xs font-medium text-teal-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {savedNotice}
          </div>
        )}
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {saving ? "Saving Confirmation..." : "Confirm Profile"}
          </button>
          <Link
            href={`/analyze/${sessionId}/recommendations`}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
          >
            View Style Recommendations -&gt;
          </Link>
        </div>
      </form>

      <FeedbackWidget sessionId={sessionId} targetType="face_analysis" />
    </div>
  );
}
