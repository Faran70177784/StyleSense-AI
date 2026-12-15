"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  Wand2,
  Palette,
  ArrowLeft,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  Download,
} from "lucide-react";
import { BeforeAfterSlider } from "@/components/tryon/BeforeAfterSlider";

const HAIR_COLOR_PRESETS = [
  { name: "Rich Espresso", hex: "#2b1b17" },
  { name: "Warm Chestnut", hex: "#6f3e26" },
  { name: "Honey Blonde", hex: "#c89d54" },
  { name: "Ash Brown", hex: "#5c5346" },
  { name: "Deep Burgundy", hex: "#5e1d2b" },
  { name: "Copper Auburn", hex: "#9c3d1e" },
];

export default function VirtualTryOnPage() {
  const params = useParams<{ analysisId: string }>();
  const searchParams = useSearchParams();
  const analysisId = params.analysisId;
  const initialStyleId = searchParams.get("styleId") || "";
  const initialType = (searchParams.get("type") as "hair_color" | "hairstyle" | "beard") || "hair_color";

  const [mode, setMode] = useState<"hair_color" | "hairstyle" | "beard">(initialType);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState(HAIR_COLOR_PRESETS[1].hex);
  const [intensity, setIntensity] = useState(0.55);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    async function loadSession() {
      try {
        const res = await fetch(`/api/analysis/${encodeURIComponent(analysisId)}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not load session.");
        setSourceUrl(data.session.sourceImageUrl);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load session.");
      } finally {
        setLoading(false);
      }
    }
    loadSession();
  }, [analysisId]);

  async function runHairColorPreview() {
    if (!sourceUrl || !canvasRef.current) return;
    setProcessing(true);
    setError("");
    setNotice("");

    try {
      const img = new Image();
      img.crossOrigin = "anonymous";
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Could not load portrait image."));
        img.src = sourceUrl;
      });

      const { FilesetResolver, ImageSegmenter } = await import("@mediapipe/tasks-vision");
      const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm"
      );
      const segmenter = await ImageSegmenter.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/image_segmenter/hair_segmenter/float32/latest/hair_segmenter.tflite",
          delegate: "CPU",
        },
        runningMode: "IMAGE",
        outputConfidenceMasks: true,
        outputCategoryMask: false,
      });

      const canvas = canvasRef.current;
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable.");
      ctx.drawImage(img, 0, 0);

      const segResult = segmenter.segment(img);
      const hairMask = segResult.confidenceMasks?.[1];
      if (!hairMask) {
        segResult.close();
        segmenter.close();
        throw new Error("Could not isolate hair region for colour preview.");
      }

      const maskArr = hairMask.getAsFloat32Array();
      const maskW = hairMask.width;
      const maskH = hairMask.height;

      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const pixels = imgData.data;

      const rT = parseInt(selectedColor.slice(1, 3), 16);
      const gT = parseInt(selectedColor.slice(3, 5), 16);
      const bT = parseInt(selectedColor.slice(5, 7), 16);

      for (let y = 0; y < canvas.height; y++) {
        const my = Math.min(maskH - 1, Math.floor((y / canvas.height) * maskH));
        for (let x = 0; x < canvas.width; x++) {
          const mx = Math.min(maskW - 1, Math.floor((x / canvas.width) * maskW));
          const prob = maskArr[my * maskW + mx];
          if (prob > 0.45) {
            const idx = (y * canvas.width + x) * 4;
            const alpha = Math.min(1, (prob - 0.45) / 0.55) * intensity;
            // Luminance-preserving tint blend
            const lum = (0.299 * pixels[idx] + 0.587 * pixels[idx + 1] + 0.114 * pixels[idx + 2]) / 255;
            const factor = Math.max(0.35, Math.min(1.4, lum * 1.6));
            pixels[idx] = Math.round(pixels[idx] * (1 - alpha) + Math.min(255, rT * factor) * alpha);
            pixels[idx + 1] = Math.round(
              pixels[idx + 1] * (1 - alpha) + Math.min(255, gT * factor) * alpha
            );
            pixels[idx + 2] = Math.round(
              pixels[idx + 2] * (1 - alpha) + Math.min(255, bT * factor) * alpha
            );
          }
        }
      }

      ctx.putImageData(imgData, 0, 0);
      segResult.close();
      segmenter.close();

      const dataUrl = canvas.toDataURL("image/jpeg", 0.88);
      setResultUrl(dataUrl);
      setNotice(
        "Browser hair-colour preview generated locally via MediaPipe hair segmentation. Note: colour recolouring is not a 3D haircut transformation."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Hair colour preview failed.");
    } finally {
      setProcessing(false);
    }
  }

  async function runGenerativeInpaint() {
    if (!sourceUrl) return;
    setProcessing(true);
    setError("");
    setNotice("");

    try {
      const img = new Image();
      img.crossOrigin = "anonymous";
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Could not load portrait image."));
        img.src = sourceUrl;
      });

      // Preserve portrait aspect ratio (max dimension <= 512px, rounded to multiples of 16)
      // so non-square portraits are NEVER stretched into a distorted square.
      const maxDim = 512;
      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
      const targetW = Math.max(128, Math.round((img.naturalWidth * scale) / 16) * 16);
      const targetH = Math.max(128, Math.round((img.naturalHeight * scale) / 16) * 16);
      const imgCanvas = document.createElement("canvas");
      imgCanvas.width = targetW;
      imgCanvas.height = targetH;
      const ictx = imgCanvas.getContext("2d")!;
      ictx.drawImage(img, 0, 0, targetW, targetH);

      const res = await fetch("/api/tryon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: analysisId,
          styleId: initialStyleId || undefined,
          tryOnType: mode,
          width: targetW,
          height: targetH,
          resizedImageBase64: imgCanvas.toDataURL("image/jpeg", 0.9),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Generative try-on failed.");

      setResultUrl(data.resultImageUrl);
      setNotice(data.disclaimer || "AI simulation preview generated.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Virtual try-on failed.");
    } finally {
      setProcessing(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[45vh] items-center justify-center gap-2 text-sm text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-teal-600" />
        Loading Virtual Try-On Studio...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <Link
            href={`/analyze/${analysisId}/recommendations`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Recommendations
          </Link>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Virtual Try-On Studio</h1>
          <p className="text-xs text-slate-500">
            Preview hair colours instantly or generate masked hairstyle/beard simulations.
          </p>
        </div>

        <div className="flex gap-1.5 rounded-xl border border-slate-200 bg-white p-1">
          {(
            [
              { id: "hair_color", label: "Hair Colour" },
              { id: "hairstyle", label: "Hairstyle" },
              { id: "beard", label: "Beard" },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setMode(m.id);
                setError("");
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                mode === m.id ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-12">
        <div className="md:col-span-7">
          {sourceUrl && resultUrl ? (
            <BeforeAfterSlider beforeUrl={sourceUrl} afterUrl={resultUrl} />
          ) : sourceUrl ? (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={sourceUrl} alt="Original portrait" className="w-full rounded-xl object-cover" />
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <p className="text-sm font-bold text-slate-900">
                No Cloud-Stored Portrait for This Session
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                This session ran in ephemeral privacy mode (storage consent was not enabled). Choose
                a local JPG/PNG/WebP portrait below to run instant browser hair-colour preview
                locally without uploading anything to cloud storage.
              </p>
              <label className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800">
                Select Local Portrait
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      setSourceUrl(URL.createObjectURL(f));
                      setResultUrl(null);
                      setError("");
                    }
                  }}
                />
              </label>
            </div>
          )}
          <canvas ref={canvasRef} className="hidden" />
        </div>

        <div className="space-y-4 md:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            {mode === "hair_color" ? (
              <>
                <div className="flex items-center gap-2">
                  <Palette className="h-4 w-4 text-teal-700" />
                  <h2 className="text-sm font-bold text-slate-900">Instant Hair Colour Preview</h2>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {HAIR_COLOR_PRESETS.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => setSelectedColor(c.hex)}
                      className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs font-medium ${
                        selectedColor === c.hex
                          ? "border-teal-600 bg-teal-50 text-teal-900"
                          : "border-slate-200 text-slate-700"
                      }`}
                    >
                      <span
                        className="h-4 w-4 rounded-full border border-slate-300"
                        style={{ backgroundColor: c.hex }}
                      />
                      {c.name}
                    </button>
                  ))}
                </div>
                <label className="block text-xs font-semibold text-slate-700">
                  Tint Intensity: {Math.round(intensity * 100)}%
                  <input
                    type="range"
                    min={0.2}
                    max={0.85}
                    step={0.05}
                    value={intensity}
                    onChange={(e) => setIntensity(Number(e.target.value))}
                    className="mt-1 w-full accent-teal-600"
                  />
                </label>
                <button
                  type="button"
                  disabled={processing}
                  onClick={runHairColorPreview}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  {processing && <Loader2 className="h-4 w-4 animate-spin" />}
                  {processing ? "Applying Hair Mask..." : "Apply Hair Colour"}
                </button>
                {resultUrl && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setResultUrl(null);
                        setNotice("");
                      }}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reset Preview
                    </button>
                    <a
                      href={resultUrl}
                      download={`stylesense-hair-color-${analysisId}.jpg`}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-teal-700 bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-900 hover:bg-teal-100"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download
                    </a>
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Wand2 className="h-4 w-4 text-teal-700" />
                    <h2 className="text-sm font-bold text-slate-900">
                      Experimental {mode === "beard" ? "Beard" : "Hairstyle"} Preview
                    </h2>
                  </div>
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                    Experimental
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-slate-600">
                  Backed by a provider-independent <code>TryOnProvider</code> interface (candidate:
                  Cloudflare Workers AI FLUX.2 Klein 4B via multi-reference image input, Zero Data
                  Retention). Disabled by default unless explicitly enabled on the server.
                </p>
                <button
                  type="button"
                  disabled={processing}
                  onClick={runGenerativeInpaint}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  {processing && <Loader2 className="h-4 w-4 animate-spin" />}
                  {processing ? "Requesting Experimental Preview..." : `Try Experimental ${mode} Preview`}
                </button>
              </>
            )}

            {notice && (
              <div className="flex items-start gap-2 rounded-lg border border-teal-200 bg-teal-50 p-3 text-xs text-teal-900">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
                <span>{notice}</span>
              </div>
            )}
            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>{error}</span>
              </div>
            )}

            <p className="text-[11px] leading-relaxed text-slate-500">
              <strong>Disclaimer:</strong> Virtual try-on outputs are AI visual simulations. Perfect
              identity preservation is not guaranteed, and actual barber/salon results vary.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
