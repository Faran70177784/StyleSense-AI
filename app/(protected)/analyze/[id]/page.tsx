"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Info,
  Loader2,
  ScanFace,
  Scissors,
} from "lucide-react";
import { FeedbackWidget } from "@/components/ui/FeedbackWidget";
import { AnalysisStepper } from "@/components/ui/AnalysisStepper";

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
    confidencePct?: number;
    secondaryConfidencePct?: number;
    probabilitiesPct?: Record<string, number>;
    captureQuality?: {
      score: number;
      warnings: string[];
      lightingOk: boolean;
      poseOk: boolean;
      framingOk?: boolean;
      framesAveraged?: number;
    };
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
            (f.estimatedFaceShape !== "inconclusive"
              ? f.estimatedFaceShape
              : f.secondaryFaceShape) ||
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
            beardLength:
              beardPresence === "yes" ? beardLength : beardPresence === "no" ? "none" : "unknown",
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
      <div className="flex min-h-[50vh] items-center justify-center gap-2 text-sm text-[#5F5E57]">
        <Loader2 className="h-5 w-5 animate-spin text-[#737A66]" aria-hidden="true" />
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
      <AnalysisStepper currentStep={2} sessionId={sessionId} />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/analyze"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5F5E57] hover:text-[#20211F]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Upload Another Photo
        </Link>
        <span className="rounded-full border border-[#E7E3DA] bg-white px-3.5 py-1 text-xs font-semibold capitalize text-[#20211F]">
          Status: {detail.session.status.replace("_", " ")}
        </span>
      </div>

      {/* Top Overview Grid */}
      <div className="grid gap-6 md:grid-cols-12">
        <div className="md:col-span-5">
          <div className="overflow-hidden rounded-3xl border border-[#E7E3DA] bg-white p-3.5 shadow-xs">
            {detail.session.sourceImageUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={detail.session.sourceImageUrl}
                alt="Analysed portrait"
                className="w-full rounded-2xl object-cover"
              />
            ) : (
              <div className="flex h-56 flex-col items-center justify-center rounded-2xl bg-[#F7F5F0] p-5 text-center text-xs text-[#5F5E57]">
                <p className="font-semibold text-[#20211F]">Ephemeral Analysis (Photo Not Stored)</p>
                <p className="mt-1.5 leading-relaxed">
                  Storage consent was not enabled, so your portrait remained local to your browser
                  and was not uploaded to cloud storage.
                </p>
              </div>
            )}
            {hair && (
              <p className="mt-3 text-center text-[11px] leading-relaxed text-[#5F5E57]">
                On-Device Hair Region Observation:{" "}
                <strong className="text-[#20211F]">
                  {Math.round(hair.segmentationCoverage * 100)}%
                </strong>{" "}
                of frame (used only for colour preview boundaries, not haircut length guessing)
              </p>
            )}
          </div>
        </div>

        {/* Face Analysis Card */}
        <div className="space-y-4 md:col-span-7">
          <div className="rounded-3xl border border-[#E7E3DA] bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ScanFace className="h-5 w-5 text-[#737A66]" aria-hidden="true" />
                <h1 className="font-display text-2xl font-semibold text-[#20211F]">
                  Face Proportion Analysis
                </h1>
              </div>
              {face && (
                <span
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                    faceLowConf
                      ? "border border-[#B69A70] bg-[#B69A70]/15 text-[#20211F]"
                      : "bg-[#737A66]/15 text-[#737A66]"
                  }`}
                >
                  {Math.round(face.confidence * 100)}% heuristic quality
                </span>
              )}
            </div>

            {face ? (
              <>
                <div className="mt-4 flex flex-wrap items-baseline gap-3">
                  <p className="font-display text-3xl font-semibold capitalize text-[#20211F]">
                    {face.estimatedFaceShape} Face
                  </p>
                  {typeof face.confidencePct === "number" ? (
                    <p className="text-xs text-[#5F5E57]">
                      <span className="font-semibold text-[#20211F]">
                        {face.confidencePct}% confidence
                      </span>
                      {face.secondaryFaceShape && (
                        <>
                          {" · Secondary: "}
                          <span className="font-semibold capitalize text-[#20211F]">
                            {face.secondaryFaceShape}
                            {typeof face.secondaryConfidencePct === "number"
                              ? ` ${face.secondaryConfidencePct}%`
                              : ""}
                          </span>
                        </>
                      )}
                    </p>
                  ) : (
                    face.secondaryFaceShape && (
                      <p className="text-xs text-[#5F5E57]">
                        Secondary similarity:{" "}
                        <span className="font-semibold capitalize text-[#20211F]">
                          {face.secondaryFaceShape}
                        </span>
                      </p>
                    )
                  )}
                </div>

                {face.captureQuality && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-[#5F5E57]">
                    <span className="rounded-full border border-[#E7E3DA] bg-[#FCFBF8] px-2.5 py-0.5 font-semibold text-[#20211F]">
                      Capture Quality: {face.captureQuality.score}/100
                    </span>
                    <span className="rounded-full border border-[#E7E3DA] bg-[#FCFBF8] px-2.5 py-0.5">
                      Pose: {face.captureQuality.poseOk ? "Aligned (±12°)" : "Slight tilt"}
                    </span>
                    <span className="rounded-full border border-[#E7E3DA] bg-[#FCFBF8] px-2.5 py-0.5">
                      Lighting: {face.captureQuality.lightingOk ? "Even" : "Uneven"}
                    </span>
                    {typeof face.captureQuality.framesAveraged === "number" &&
                      face.captureQuality.framesAveraged > 1 && (
                        <span className="rounded-full bg-[#737A66]/15 px-2.5 py-0.5 font-semibold text-[#565C4B]">
                          {face.captureQuality.framesAveraged} frames averaged
                        </span>
                      )}
                  </div>
                )}

                <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] p-3">
                    <p className="text-[#5F5E57]">Length / Width Ratio</p>
                    <p className="mt-0.5 text-base font-semibold text-[#20211F]">
                      {face.ratios.lengthToWidth}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] p-3">
                    <p className="text-[#5F5E57]">Forehead / Jaw Ratio</p>
                    <p className="mt-0.5 text-base font-semibold text-[#20211F]">
                      {face.ratios.foreheadToJaw}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] p-3">
                    <p className="text-[#5F5E57]">Cheekbone / Jaw Ratio</p>
                    <p className="mt-0.5 text-base font-semibold text-[#20211F]">
                      {face.ratios.cheekboneToJaw}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] p-3">
                    <p className="text-[#5F5E57]">Chin Taper Angle</p>
                    <p className="mt-0.5 text-base font-semibold text-[#20211F]">
                      {face.ratios.chinAngleDeg}°
                    </p>
                  </div>
                </div>

                <p className="mt-4 flex items-start gap-1.5 text-[11px] leading-relaxed text-[#5F5E57]">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Geometric landmark ratios provide a structured estimate, not a universal label.
                  Hairlines, beards, and camera angles can shift proportions — confirm or adjust
                  below.
                </p>
              </>
            ) : (
              <p className="mt-3 text-xs text-[#5F5E57]">
                No face analysis record found for this session.
              </p>
            )}
          </div>

          {/* Low Confidence / Unavailable Hair AI Notice */}
          {(faceLowConf || hairLowConf) && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-[#B69A70]/60 bg-[#B69A70]/10 p-4 text-xs text-[#20211F]">
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-[#B69A70]"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold">
                  {faceLowConf
                    ? "Low facial landmark confidence (< 60%) — retake recommended"
                    : "Please review & confirm uncertain traits"}
                </p>
                <p className="mt-0.5 leading-relaxed text-[#5F5E57]">
                  {!hair
                    ? "On-device hair region analysis is recorded, and your manual trait confirmation ensures accurate ranking below."
                    : hair.aiEstimates.uncertaintyNote ||
                      "Confidence is below 60% due to lighting, hair coverage, or head angle. Retake a brighter front-facing portrait or review any trait below before generating recommendations."}
                </p>
                {faceLowConf && (
                  <Link
                    href="/analyze"
                    className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-[#242521] px-4 py-1.5 text-[11px] font-semibold text-[#F7F5F0] hover:bg-[#2F312B]"
                  >
                    Retake or Upload a Clearer Photo
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Human-in-the-Loop Confirmation & Correction Form */}
      <form
        onSubmit={handleConfirm}
        className="space-y-5 rounded-3xl border border-[#E7E3DA] bg-white p-6 shadow-xs sm:p-8"
      >
        <div className="flex items-center gap-2.5">
          <Scissors className="h-5 w-5 text-[#737A66]" aria-hidden="true" />
          <div>
            <h2 className="font-display text-xl font-semibold text-[#20211F]">
              Confirm or Adjust Face, Hair &amp; Beard Profile
            </h2>
            <p className="text-xs text-[#5F5E57]">
              User-provided hair &amp; beard traits — never inferred from mask coverage or preferences.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="faceShape" className="block text-xs font-semibold text-[#20211F]">
              Confirmed Face Shape
            </label>
            <select
              id="faceShape"
              value={faceShape}
              onChange={(e) => setFaceShape(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2.5 text-sm capitalize text-[#20211F] focus:border-[#737A66] focus:bg-white focus:outline-none"
            >
              {["oval", "round", "square", "oblong", "heart", "diamond"].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="hairTexture" className="block text-xs font-semibold text-[#20211F]">
              Hair Texture
            </label>
            <select
              id="hairTexture"
              value={hairTexture}
              onChange={(e) => setHairTexture(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2.5 text-sm capitalize text-[#20211F] focus:border-[#737A66] focus:bg-white focus:outline-none"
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
            <label htmlFor="hairLength" className="block text-xs font-semibold text-[#20211F]">
              Current Hair Length (User-Provided)
            </label>
            <select
              id="hairLength"
              value={hairLength}
              onChange={(e) => setHairLength(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2.5 text-sm capitalize text-[#20211F] focus:border-[#737A66] focus:bg-white focus:outline-none"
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
            <label htmlFor="hairDensity" className="block text-xs font-semibold text-[#20211F]">
              Hair Density (User-Provided)
            </label>
            <select
              id="hairDensity"
              value={hairDensity}
              onChange={(e) => setHairDensity(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2.5 text-sm capitalize text-[#20211F] focus:border-[#737A66] focus:bg-white focus:outline-none"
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
            <label htmlFor="beardPresence" className="block text-xs font-semibold text-[#20211F]">
              Beard Presence (User-Provided)
            </label>
            <select
              id="beardPresence"
              value={beardPresence}
              onChange={(e) => {
                const val = e.target.value as "unknown" | "yes" | "no";
                setBeardPresence(val);
                if (val === "no") setBeardLength("none");
                else if (val === "unknown") setBeardLength("unknown");
                else if (beardLength === "none" || beardLength === "unknown") {
                  setBeardLength("stubble");
                }
              }}
              className="mt-1.5 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2.5 text-sm text-[#20211F] focus:border-[#737A66] focus:bg-white focus:outline-none"
            >
              <option value="unknown">Not specified</option>
              <option value="no">No Beard / Clean-Shaven</option>
              <option value="yes">Beard / Facial Hair Present</option>
            </select>
          </div>

          <div>
            <label htmlFor="beardLength" className="block text-xs font-semibold text-[#20211F]">
              Current Beard Length (User-Provided)
            </label>
            <select
              id="beardLength"
              disabled={beardPresence !== "yes"}
              value={
                beardPresence === "yes"
                  ? beardLength
                  : beardPresence === "no"
                    ? "none"
                    : "unknown"
              }
              onChange={(e) => setBeardLength(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2.5 text-sm capitalize text-[#20211F] focus:border-[#737A66] focus:bg-white focus:outline-none disabled:bg-[#F7F5F0] disabled:text-[#5F5E57]"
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
          <div className="flex items-center gap-2 rounded-xl border border-[#737A66]/30 bg-[#737A66]/10 px-3.5 py-2.5 text-xs font-medium text-[#20211F]">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#737A66]" aria-hidden="true" />
            {savedNotice}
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

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-full bg-[#242521] px-6 py-2.5 text-sm font-semibold text-[#F7F5F0] hover:bg-[#2F312B] disabled:opacity-60"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {saving ? "Saving Confirmation..." : "Confirm Profile"}
          </button>
          <Link
            href={`/analyze/${sessionId}/recommendations`}
            className="inline-flex items-center gap-2 rounded-full bg-[#B69A70] px-6 py-2.5 text-sm font-semibold text-[#20211F] transition-colors hover:bg-[#C6AD87]"
          >
            View Style Recommendations
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </form>

      <FeedbackWidget sessionId={sessionId} targetType="face_analysis" />
    </div>
  );
}
