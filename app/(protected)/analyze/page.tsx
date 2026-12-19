"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Loader2,
  RefreshCw,
  ScanFace,
  ShieldCheck,
  Trash2,
  UploadCloud,
} from "lucide-react";
import {
  captureStabilizedCameraVision,
  runClientFaceAndHairVision,
  type ClientVisionExtraction,
} from "@/lib/mediapipe-client";
import { validateFaceQuality } from "@/lib/face-shape";
import { AnalysisStepper } from "@/components/ui/AnalysisStepper";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 4 * 1024 * 1024; // 4 MB

/**
 * Re-encodes image through an HTML canvas to resize (<=1280px) and strip all EXIF/GPS metadata.
 */
async function compressAndStripExif(file: File): Promise<File> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 1280;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const scale = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return resolve(file);
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) return resolve(file);
          resolve(new File([blob], file.name.replace(/\.\w+$/, ".jpg"), { type: "image/jpeg" }));
        },
        "image/jpeg",
        0.86
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Corrupted or unreadable image file."));
    };
    img.src = objectUrl;
  });
}

export default function AnalyzeUploadPage() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const previewImgRef = useRef<HTMLImageElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [capturingMultiFrame, setCapturingMultiFrame] = useState(false);
  const [stabilizedVision, setStabilizedVision] = useState<ClientVisionExtraction | null>(null);
  const [preScanWarnings, setPreScanWarnings] = useState<string[]>([]);
  const [pendingVision, setPendingVision] = useState<ClientVisionExtraction | null>(null);

  // 4-part granular consent — ALL permissions default to false (explicit opt-in only)
  const [consentProcess, setConsentProcess] = useState(false);
  const [consentStore, setConsentStore] = useState(false);
  const [consentExternalPreview, setConsentExternalPreview] = useState(false);
  const [consentAcademic, setConsentAcademic] = useState(false);

  const [statusText, setStatusText] = useState("");
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  function stopCamera() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraActive(false);
  }

  async function startCamera() {
    setError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Camera capture is not supported in this browser. Please upload a photo instead.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 960 }, height: { ideal: 960 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 50);
    } catch {
      setError("Camera permission was denied or no camera was found. You can upload a photo instead.");
    }
  }

  async function captureFromCamera() {
    if (!videoRef.current || capturingMultiFrame) return;
    setCapturingMultiFrame(true);
    setError("");
    setPreScanWarnings([]);
    setPendingVision(null);
    setStatusText("Stabilizing landmarks across 6 live frames (hold still)...");
    try {
      const { file, vision } = await captureStabilizedCameraVision(
        videoRef.current,
        6,
        (done, total) => setStatusText(`Stabilizing 468 landmarks (${done}/${total} frames)...`)
      );
      stopCamera();
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setStabilizedVision(vision);
      const quality = validateFaceQuality(vision.qualityChecks);
      if (!quality.passed) {
        setError(quality.reasons.join(" "));
      } else if (quality.warnings.length > 0) {
        setPreScanWarnings(quality.warnings);
      }
    } catch {
      // Fallback to single-frame canvas snapshot if MediaPipe stream capture fails
      const video = videoRef.current;
      if (video) {
        const canvas = document.createElement("canvas");
        canvas.width = video.videoWidth || 720;
        canvas.height = video.videoHeight || 720;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          canvas.toBlob(
            (blob) => {
              if (!blob) return;
              const file = new File([blob], "camera-portrait.jpg", { type: "image/jpeg" });
              stopCamera();
              handleFileSelect(file);
            },
            "image/jpeg",
            0.9
          );
        }
      }
    } finally {
      setCapturingMultiFrame(false);
      setStatusText("");
    }
  }

  function handleFileSelect(file: File | undefined) {
    setError("");
    setPreScanWarnings([]);
    setPendingVision(null);
    setStabilizedVision(null);
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError("Unsupported file type. Please upload a JPG, PNG, or WebP photograph.");
      setSelectedFile(null);
      setPreviewUrl(null);
      return;
    }

    if (file.size > MAX_BYTES) {
      setError("Image exceeds the 4 MB upload limit. Please choose a smaller photo.");
      setSelectedFile(null);
      setPreviewUrl(null);
      return;
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  function handleRemoveImage() {
    setSelectedFile(null);
    setPreviewUrl(null);
    setStabilizedVision(null);
    setPreScanWarnings([]);
    setPendingVision(null);
    setError("");
    if (inputRef.current) inputRef.current.value = "";
  }

  async function submitWithVision(vision: ClientVisionExtraction) {
    if (!selectedFile) return;
    setRunning(true);
    setError("");
    try {
      // Step 2: Persist granular consent on the server BEFORE uploading or processing
      setStatusText("Recording your granular privacy consent...");
      const consentRes = await fetch("/api/consent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          processForAnalysis: consentProcess,
          storeImageForHistory: consentStore,
          externalGenerativePreview: consentExternalPreview,
          academicEvaluationUse: consentAcademic,
        }),
      });
      const consentData = await consentRes.json().catch(() => ({}));
      if (!consentRes.ok || !consentData.consentId) {
        throw new Error(
          consentData.error || "Unable to record your consent on the server. Photo was not uploaded."
        );
      }

      // Step 3: Strip EXIF/GPS & create analysis session using server-verified consentId
      setStatusText("Stripping EXIF metadata & creating analysis session...");
      const compressed = await compressAndStripExif(selectedFile);
      const formData = new FormData();
      formData.append("file", compressed);
      formData.append("consentId", consentData.consentId);

      const uploadRes = await fetch("/api/uploads", { method: "POST", body: formData });
      const uploadData = await uploadRes.json();
      if (!uploadRes.ok) {
        throw new Error(uploadData.error || "Image upload failed.");
      }

      const sessionId: string = uploadData.sessionId;

      // Step 4: Server-side Face Shape Estimation & Validation (treats client data as untrusted)
      setStatusText("Validating measurements & computing soft facial probabilities...");
      const faceRes = await fetch("/api/analysis/face", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          boundingBox: vision.boundingBox,
          qualityChecks: vision.qualityChecks,
          ratios: vision.ratios,
          framesAveraged: vision.framesAveraged,
        }),
      });
      const faceData = await faceRes.json();
      if (!faceRes.ok) {
        throw new Error(faceData.error || "Face analysis failed.");
      }

      // Step 5: Privacy-safe hair characteristic profile (no photos sent to Gemini Free Tier)
      setStatusText("Preparing hair & beard characteristic profile...");
      await fetch("/api/analysis/hair", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          segmentationCoverage: vision.segmentationCoverage,
        }),
      }).catch(() => {});

      router.push(`/analyze/${sessionId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analysis failed. Please try again.");
      setRunning(false);
      setStatusText("");
    }
  }

  async function handleRunPipeline(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedFile || !previewImgRef.current) {
      setError("Please upload or capture a photo first.");
      return;
    }
    if (!consentProcess) {
      setError("Please confirm processing consent (#1) before running analysis.");
      return;
    }

    setRunning(true);
    setError("");
    setPreScanWarnings([]);

    try {
      // Step 1: Browser-side MediaPipe Face Detection, 478 Landmarks, Pose/Lighting Gate & Hair Segmentation
      setStatusText(
        stabilizedVision
          ? "Validating multi-frame averaged landmarks..."
          : "Detecting face, 478 landmarks, head pose & lighting (MediaPipe)..."
      );
      const vision =
        stabilizedVision ?? (await runClientFaceAndHairVision(previewImgRef.current));

      const quality = validateFaceQuality(vision.qualityChecks);
      if (!quality.passed) {
        setError(quality.reasons.join(" "));
        setRunning(false);
        setStatusText("");
        return;
      }

      // Pause to surface soft pre-scan pose/distance/lighting warnings so user can retry or proceed
      if (quality.warnings.length > 0 && !pendingVision) {
        setPreScanWarnings(quality.warnings);
        setPendingVision(vision);
        setRunning(false);
        setStatusText("");
        return;
      }

      await submitWithVision(vision);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analysis failed. Please try again.");
      setRunning(false);
      setStatusText("");
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <AnalysisStepper currentStep={1} />

      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5F5E57]">
          Guided Consultation
        </p>
        <h1 className="font-display mt-1 text-3xl font-semibold text-[#20211F]">
          Face, Hair &amp; Beard Proportion Analysis
        </h1>
        <p className="mt-1 text-sm text-[#5F5E57]">
          Upload or capture a clear, front-facing photo. MediaPipe runs locally in your browser to
          extract 478 facial landmarks and hair coverage before server-side ratio scoring.
        </p>
      </div>

      {/* Photo Guidance Grid */}
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          {
            title: "Front-Facing Pose",
            detail: "Look straight toward the lens with relaxed facial muscles.",
          },
          {
            title: "Even Lighting",
            detail: "Avoid harsh shadows across the jawline or forehead.",
          },
          {
            title: "EXIF Stripped",
            detail: "GPS & camera metadata are stripped in-browser before any upload.",
          },
        ].map((item) => (
          <div
            key={item.title}
            className="rounded-2xl border border-[#E7E3DA] bg-white p-4 text-xs shadow-xs"
          >
            <div className="flex items-center gap-1.5 font-semibold text-[#20211F]">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#737A66]" aria-hidden="true" />
              {item.title}
            </div>
            <p className="mt-1 leading-relaxed text-[#5F5E57]">{item.detail}</p>
          </div>
        ))}
      </div>

      <form
        onSubmit={handleRunPipeline}
        className="space-y-6 rounded-3xl border border-[#E7E3DA] bg-white p-6 shadow-xs sm:p-8"
      >
        {/* Camera Capture View */}
        {cameraActive ? (
          <div className="space-y-3 rounded-2xl border border-[#E7E3DA] bg-[#242521] p-4 text-center">
            <p className="text-[11px] font-medium tracking-wide text-[#D7BE96]">
              Neutral expression &middot; level chin &middot; even lighting
            </p>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="mx-auto max-h-72 rounded-xl object-cover"
            />
            {capturingMultiFrame && statusText && (
              <p className="text-xs font-medium text-[#F7F5F0]">{statusText}</p>
            )}
            <div className="flex justify-center gap-3">
              <button
                type="button"
                disabled={capturingMultiFrame}
                onClick={captureFromCamera}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#B69A70] px-5 py-2 text-xs font-semibold text-[#20211F] hover:bg-[#C6AD87] disabled:opacity-60"
              >
                {capturingMultiFrame ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Camera className="h-4 w-4" aria-hidden="true" />
                )}
                {capturingMultiFrame ? "Stabilizing 6 Frames..." : "Capture Stabilized Portrait (6 Frames)"}
              </button>
              <button
                type="button"
                disabled={capturingMultiFrame}
                onClick={stopCamera}
                className="rounded-full border border-white/25 px-5 py-2 text-xs font-semibold text-[#F7F5F0] hover:bg-white/10 disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-center text-[11px] font-medium text-[#5F5E57]">
              Capture tip: <strong className="text-[#20211F]">Neutral expression · level chin · even lighting</strong> (head tilt within ±12°)
            </p>
            <div
              onClick={() => !running && !previewUrl && inputRef.current?.click()}
              className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#E7E3DA] bg-[#FCFBF8] px-6 py-9 text-center transition-colors hover:border-[#B69A70] hover:bg-[#F7F5F0]/60"
            >
              <input
                ref={inputRef}
                id="portrait-upload"
                name="portraitUpload"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => handleFileSelect(e.target.files?.[0])}
              />
              {previewUrl ? (
                <div className="space-y-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    ref={previewImgRef}
                    src={previewUrl}
                    alt="Selected portrait preview"
                    crossOrigin="anonymous"
                    className="mx-auto max-h-64 rounded-2xl object-contain ring-1 ring-[#E7E3DA]"
                  />
                  <div className="flex justify-center gap-2">
                    <button
                      type="button"
                      disabled={running}
                      onClick={(e) => {
                        e.stopPropagation();
                        inputRef.current?.click();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E3DA] bg-white px-4 py-1.5 text-xs font-semibold text-[#20211F] hover:bg-[#F7F5F0]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      Replace Photo
                    </button>
                    <button
                      type="button"
                      disabled={running}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveImage();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-4 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F7F5F0] text-[#737A66]">
                    <UploadCloud className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <p className="mt-3 text-sm font-semibold text-[#20211F]">
                    Click to select a front-facing photo
                  </p>
                  <p className="mt-1 text-xs text-[#5F5E57]">
                    JPG, PNG, or WebP · Min 256×256 px · Max 4 MB
                  </p>
                </>
              )}
            </div>

            {!previewUrl && (
              <div className="flex justify-center">
                <button
                  type="button"
                  disabled={running}
                  onClick={startCamera}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E3DA] bg-white px-4 py-2 text-xs font-semibold text-[#20211F] transition-colors hover:border-[#B69A70] hover:bg-[#F7F5F0]"
                >
                  <Camera className="h-4 w-4 text-[#737A66]" aria-hidden="true" />
                  Use Device Camera Instead
                </button>
              </div>
            )}
          </div>
        )}

        {/* 4-Part Granular Consent */}
        <fieldset className="space-y-3 rounded-2xl border border-[#E7E3DA] bg-[#FCFBF8] p-5 text-xs text-[#20211F]">
          <legend className="px-1.5 text-xs font-semibold uppercase tracking-wide text-[#5F5E57]">
            Photo Privacy &amp; Granular Consent
          </legend>

          <label className="flex items-start gap-2.5">
            <input
              type="checkbox"
              checked={consentProcess}
              onChange={(e) => setConsentProcess(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-[#E7E3DA] accent-[#242521]"
            />
            <span className="leading-relaxed">
              <strong>(Required)</strong> Process this photograph for facial landmark extraction and
              grooming recommendations.{" "}
              <Link
                href="/privacy"
                className="font-semibold text-[#737A66] underline underline-offset-2"
              >
                Privacy Policy
              </Link>
            </span>
          </label>

          <label className="flex items-start gap-2.5">
            <input
              type="checkbox"
              checked={consentStore}
              onChange={(e) => setConsentStore(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-[#E7E3DA] accent-[#242521]"
            />
            <span className="leading-relaxed text-[#5F5E57]">
              <strong className="text-[#20211F]">(Optional)</strong> Store my resized, EXIF-stripped
              photo in History so I can revisit it and use Virtual Try-On later.
            </span>
          </label>

          <label className="flex items-start gap-2.5">
            <input
              type="checkbox"
              checked={consentExternalPreview}
              onChange={(e) => setConsentExternalPreview(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-[#E7E3DA] accent-[#242521]"
            />
            <span className="leading-relaxed text-[#5F5E57]">
              <strong className="text-[#20211F]">(Optional)</strong> Allow sending a resized
              portrait to an experimental external generative preview provider if I explicitly click
              Generate later.
            </span>
          </label>

          <label className="flex items-start gap-2.5">
            <input
              type="checkbox"
              checked={consentAcademic}
              onChange={(e) => setConsentAcademic(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-[#E7E3DA] accent-[#242521]"
            />
            <span className="leading-relaxed text-[#5F5E57]">
              <strong className="text-[#20211F]">(Optional)</strong> Allow anonymized academic
              evaluation of this session (disabled by default; never required).
            </span>
          </label>
        </fieldset>

        {stabilizedVision && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-[#737A66]/35 bg-[#737A66]/10 px-3.5 py-2 text-xs text-[#20211F]">
            <span className="font-medium">
              Multi-frame landmark stabilization complete ({stabilizedVision.framesAveraged ?? 1} stable frames averaged
              {stabilizedVision.framesDiscarded ? `, ${stabilizedVision.framesDiscarded} outlier discarded` : ""}).
            </span>
          </div>
        )}

        {preScanWarnings.length > 0 && (
          <div
            role="status"
            className="space-y-2.5 rounded-2xl border border-[#B69A70] bg-[#B69A70]/12 p-4 text-xs text-[#20211F]"
          >
            <p className="font-semibold text-[#20211F]">
              Pre-Scan Quality Warnings (Retake Recommended for Highest Accuracy)
            </p>
            <ul className="list-disc space-y-1 pl-4 text-[#5F5E57]">
              {preScanWarnings.map((w, idx) => (
                <li key={idx}>{w}</li>
              ))}
            </ul>
            {pendingVision && (
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleRemoveImage}
                  className="rounded-full border border-[#242521] bg-white px-4 py-1.5 text-[11px] font-semibold text-[#20211F] hover:bg-[#F7F5F0]"
                >
                  Retry / Replace Photo
                </button>
                <button
                  type="button"
                  disabled={running}
                  onClick={() => submitWithVision(pendingVision)}
                  className="rounded-full bg-[#242521] px-4 py-1.5 text-[11px] font-semibold text-[#F7F5F0] hover:bg-[#2F312B] disabled:opacity-50"
                >
                  Continue Anyway
                </button>
              </div>
            )}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={!selectedFile || !consentProcess || running}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-[#242521] px-6 py-3.5 text-sm font-semibold text-[#F7F5F0] transition-colors hover:bg-[#2F312B] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {running ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-[#B69A70]" aria-hidden="true" />
              {statusText || "Running Analysis..."}
            </>
          ) : (
            <>
              <ScanFace className="h-4 w-4 text-[#B69A70]" aria-hidden="true" />
              Run Face, Hair &amp; Beard Analysis
            </>
          )}
        </button>

        <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#5F5E57]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#737A66]" aria-hidden="true" />
          On-device vision analysis runs privately in your browser — portraits are never sent to Gemini Free Tier.
        </p>
      </form>
    </div>
  );
}
