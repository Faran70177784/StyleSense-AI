"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  UploadCloud,
  Camera,
  ShieldCheck,
  AlertCircle,
  Loader2,
  ScanFace,
  Trash2,
  RefreshCw,
} from "lucide-react";
import { runClientFaceAndHairVision } from "@/lib/mediapipe-client";
import { validateFaceQuality } from "@/lib/face-shape";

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

  function captureFromCamera() {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 720;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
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

  function handleFileSelect(file: File | undefined) {
    setError("");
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
    setError("");
    if (inputRef.current) inputRef.current.value = "";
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

    try {
      // Step 1: Browser-side MediaPipe Face Detection, 478 Landmarks, Sharpness & Hair Segmentation
      setStatusText("Detecting face, 478 landmarks, sharpness & hair region (MediaPipe)...");
      const vision = await runClientFaceAndHairVision(previewImgRef.current);

      const quality = validateFaceQuality(vision.qualityChecks);
      if (!quality.passed) {
        setError(quality.reasons.join(" "));
        setRunning(false);
        setStatusText("");
        return;
      }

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

      // Step 3: Server-side Face Shape Estimation & Validation (treats client data as untrusted)
      setStatusText("Validating measurements & computing facial proportions...");
      const faceRes = await fetch("/api/analysis/face", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          boundingBox: vision.boundingBox,
          qualityChecks: vision.qualityChecks,
          ratios: vision.ratios,
        }),
      });
      const faceData = await faceRes.json();
      if (!faceRes.ok) {
        throw new Error(faceData.error || "Face analysis failed.");
      }

      // Step 4: Privacy-safe hair characteristic profile (no photos sent to Gemini Free Tier)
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

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">AI Face, Hair &amp; Beard Analysis</h1>
        <p className="mt-1 text-sm text-slate-600">
          Upload or capture a clear, front-facing photo. MediaPipe runs locally in your browser to
          extract 478 facial landmarks and hair coverage before server-side ratio scoring.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-600">
        <p className="font-semibold text-slate-900">Photo Quality Checklist:</p>
        <ul className="mt-1.5 list-disc space-y-1 pl-4">
          <li>Minimum resolution 256×256 px (JPG, PNG, or WebP up to 4 MB).</li>
          <li>Exactly one face, looking straight at the camera in even lighting without blur.</li>
          <li>EXIF and GPS location metadata are stripped automatically before upload.</li>
        </ul>
      </div>

      <form
        onSubmit={handleRunPipeline}
        className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        {/* Camera Capture View */}
        {cameraActive ? (
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-950 p-4 text-center">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="mx-auto max-h-72 rounded-lg object-cover"
            />
            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={captureFromCamera}
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-500"
              >
                <Camera className="h-4 w-4" />
                Capture Portrait
              </button>
              <button
                type="button"
                onClick={stopCamera}
                className="rounded-lg border border-slate-600 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div
              onClick={() => !running && !previewUrl && inputRef.current?.click()}
              className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-6 py-8 text-center transition-colors hover:border-teal-500 hover:bg-teal-50/30"
            >
              <input
                ref={inputRef}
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
                    className="mx-auto max-h-64 rounded-xl object-contain ring-1 ring-slate-200"
                  />
                  <div className="flex justify-center gap-2">
                    <button
                      type="button"
                      disabled={running}
                      onClick={(e) => {
                        e.stopPropagation();
                        inputRef.current?.click();
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Replace Photo
                    </button>
                    <button
                      type="button"
                      disabled={running}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveImage();
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <UploadCloud className="h-10 w-10 text-slate-400" />
                  <p className="mt-3 text-sm font-semibold text-slate-800">
                    Click to select a front-facing photo
                  </p>
                  <p className="mt-1 text-xs text-slate-500">JPG, PNG, or WebP · Max 4 MB</p>
                </>
              )}
            </div>

            {!previewUrl && (
              <div className="flex justify-center">
                <button
                  type="button"
                  disabled={running}
                  onClick={startCamera}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Camera className="h-4 w-4 text-teal-700" />
                  Use Device Camera Instead
                </button>
              </div>
            )}
          </div>
        )}

        {/* 4-Part Granular Consent */}
        <fieldset className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700">
          <legend className="px-1 text-xs font-bold text-slate-900">
            Photo Privacy &amp; Consent Controls
          </legend>

          <label className="flex items-start gap-2.5">
            <input
              type="checkbox"
              checked={consentProcess}
              onChange={(e) => setConsentProcess(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
            />
            <span>
              <strong>(Required)</strong> Process this photograph for facial landmark extraction and
              grooming recommendations.{" "}
              <Link href="/privacy" className="font-semibold text-teal-700 underline">
                Privacy Policy
              </Link>
            </span>
          </label>

          <label className="flex items-start gap-2.5">
            <input
              type="checkbox"
              checked={consentStore}
              onChange={(e) => setConsentStore(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
            />
            <span>
              <strong>(Optional)</strong> Store my resized, EXIF-stripped photo in History so I can
              revisit it and use Virtual Try-On later.
            </span>
          </label>

          <label className="flex items-start gap-2.5">
            <input
              type="checkbox"
              checked={consentExternalPreview}
              onChange={(e) => setConsentExternalPreview(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
            />
            <span>
              <strong>(Optional)</strong> Allow sending a resized portrait to an experimental
              external generative preview provider if I explicitly click Generate later.
            </span>
          </label>

          <label className="flex items-start gap-2.5">
            <input
              type="checkbox"
              checked={consentAcademic}
              onChange={(e) => setConsentAcademic(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
            />
            <span>
              <strong>(Optional)</strong> Allow anonymized academic evaluation of this session
              (disabled by default; never required).
            </span>
          </label>
        </fieldset>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={!selectedFile || !consentProcess || running}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {running ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-teal-400" />
              {statusText || "Running Analysis..."}
            </>
          ) : (
            <>
              <ScanFace className="h-4 w-4 text-teal-400" />
              Run Face, Hair &amp; Beard Analysis
            </>
          )}
        </button>

        <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
          <ShieldCheck className="h-3.5 w-3.5 text-teal-600" />
          Landmarks run locally via MediaPipe WASM · Photos are never sent to Gemini Free Tier.
        </p>
      </form>
    </div>
  );
}
