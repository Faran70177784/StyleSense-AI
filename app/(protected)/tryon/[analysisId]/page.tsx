"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Download,
  Loader2,
  Palette,
  RotateCcw,
  Wand2,
} from "lucide-react";
import { BeforeAfterSlider } from "@/components/tryon/BeforeAfterSlider";
import { AnalysisStepper } from "@/components/ui/AnalysisStepper";

const HAIR_COLOR_PRESETS = [
  { name: "Rich Espresso", hex: "#2b1b17" },
  { name: "Warm Chestnut", hex: "#6f3e26" },
  { name: "Honey Blonde", hex: "#c89d54" },
  { name: "Ash Brown", hex: "#5c5346" },
  { name: "Deep Burgundy", hex: "#5e1d2b" },
  { name: "Copper Auburn", hex: "#9c3d1e" },
];

interface CachedHairMask {
  sourceUrl: string;
  width: number;
  height: number;
  basePixels: Uint8ClampedArray;
  maskArr: Float32Array;
  maskW: number;
  maskH: number;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / Math.max(1e-5, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export default function VirtualTryOnPage() {
  const params = useParams<{ analysisId: string }>();
  const searchParams = useSearchParams();
  const analysisId = params.analysisId;
  const initialStyleId = searchParams.get("styleId") || "";
  const initialType =
    (searchParams.get("type") as "hair_color" | "hairstyle" | "beard") || "hair_color";

  const [mode, setMode] = useState<"hair_color" | "hairstyle" | "beard">(initialType);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState(HAIR_COLOR_PRESETS[1].hex);
  const [intensity, setIntensity] = useState(0.55);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [statusLabel, setStatusLabel] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const maskCacheRef = useRef<CachedHairMask | null>(null);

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

  async function ensureHairMask(url: string): Promise<CachedHairMask> {
    if (maskCacheRef.current?.sourceUrl === url) {
      return maskCacheRef.current;
    }

    setStatusLabel("Initializing on-device hair mask model (one-time per portrait)...");
    const img = new Image();
    img.crossOrigin = "anonymous";
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Could not load portrait image."));
      img.src = url;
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
    if (!canvas) {
      segmenter.close();
      throw new Error("Canvas unavailable.");
    }
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      segmenter.close();
      throw new Error("Canvas context unavailable.");
    }
    ctx.drawImage(img, 0, 0);

    const segResult = segmenter.segment(img);
    const hairMask = segResult.confidenceMasks?.[1];
    if (!hairMask) {
      segResult.close();
      segmenter.close();
      throw new Error("Could not isolate hair region for colour preview.");
    }

    const maskArrCopy = new Float32Array(hairMask.getAsFloat32Array());
    const maskW = hairMask.width;
    const maskH = hairMask.height;
    const basePixels = new Uint8ClampedArray(ctx.getImageData(0, 0, canvas.width, canvas.height).data);

    segResult.close();
    segmenter.close();

    const cached: CachedHairMask = {
      sourceUrl: url,
      width: canvas.width,
      height: canvas.height,
      basePixels,
      maskArr: maskArrCopy,
      maskW,
      maskH,
    };
    maskCacheRef.current = cached;
    return cached;
  }

  async function runHairColorPreview() {
    if (!sourceUrl || !canvasRef.current) return;
    setProcessing(true);
    setError("");
    setNotice("");

    try {
      const cached = await ensureHairMask(sourceUrl);
      setStatusLabel("Blending shade with hair strand highlights...");

      const canvas = canvasRef.current;
      canvas.width = cached.width;
      canvas.height = cached.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable.");

      const outputData = ctx.createImageData(cached.width, cached.height);
      outputData.data.set(cached.basePixels);
      const pixels = outputData.data;

      const rT = parseInt(selectedColor.slice(1, 3), 16);
      const gT = parseInt(selectedColor.slice(3, 5), 16);
      const bT = parseInt(selectedColor.slice(5, 7), 16);
      const targetLum = (0.299 * rT + 0.587 * gT + 0.114 * bT) / 255;

      for (let y = 0; y < cached.height; y++) {
        const my = Math.min(cached.maskH - 1, Math.floor((y / cached.height) * cached.maskH));
        for (let x = 0; x < cached.width; x++) {
          const mx = Math.min(cached.maskW - 1, Math.floor((x / cached.width) * cached.maskW));
          const prob = cached.maskArr[my * cached.maskW + mx];
          if (prob > 0.52) {
            const idx = (y * cached.width + x) * 4;
            const rS = pixels[idx];
            const gS = pixels[idx + 1];
            const bS = pixels[idx + 2];

            // Soft edge feathering & warm skin-tone transition guard to prevent hairline/temple spill
            let edgeWeight = smoothstep(0.52, 0.84, prob);
            const looksWarmSkin = rS > gS + 14 && gS > bS + 10 && rS > 110;
            if (prob < 0.78 && looksWarmSkin) {
              edgeWeight *= 0.25;
            }

            const alpha = edgeWeight * intensity;
            if (alpha > 0.01) {
              const srcLum = (0.299 * rS + 0.587 * gS + 0.114 * bS) / 255;
              // Gentle highlight preservation & lift so lighter tones stay rich rather than muddy on dark hair
              const liftedLum = srcLum + Math.max(0, targetLum - srcLum) * 0.34 * edgeWeight;
              const factor = Math.max(0.32, Math.min(1.45, liftedLum / Math.max(0.18, targetLum) * 0.95));
              pixels[idx] = Math.round(rS * (1 - alpha) + Math.min(255, rT * factor) * alpha);
              pixels[idx + 1] = Math.round(gS * (1 - alpha) + Math.min(255, gT * factor) * alpha);
              pixels[idx + 2] = Math.round(bS * (1 - alpha) + Math.min(255, bT * factor) * alpha);
            }
          }
        }
      }

      ctx.putImageData(outputData, 0, 0);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
      setResultUrl(dataUrl);
      setNotice(
        "On-device hair-colour tint preview generated locally. Colour tinting previews shade direction and does not alter 3D haircut geometry."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Hair colour preview failed.");
    } finally {
      setProcessing(false);
      setStatusLabel("");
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
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="h-16 animate-pulse rounded-2xl border border-[#E7E3DA] bg-white/80" />
        <div className="grid gap-6 md:grid-cols-12">
          <div className="h-96 animate-pulse rounded-3xl border border-[#E7E3DA] bg-white/80 md:col-span-7" />
          <div className="h-80 animate-pulse rounded-3xl border border-[#E7E3DA] bg-white/80 md:col-span-5" />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <AnalysisStepper currentStep={4} sessionId={analysisId} />

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Link
            href={`/analyze/${analysisId}/recommendations`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5F5E57] hover:text-[#20211F]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Recommendations
          </Link>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[#20211F]">
            Virtual Try-On Studio
          </h1>
          <p className="text-xs text-[#5F5E57]">
            Preview hair colour shades locally on-device with soft edge feathering and a draggable Before/After comparison.
          </p>
        </div>

        <div className="inline-flex gap-1 rounded-full border border-[#E7E3DA] bg-white p-1">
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
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                mode === m.id
                  ? "bg-[#242521] text-[#F7F5F0]"
                  : "text-[#5F5E57] hover:bg-[#F7F5F0] hover:text-[#20211F]"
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
            <div className="overflow-hidden rounded-3xl border border-[#E7E3DA] bg-[#1A1B18] p-2 shadow-xs">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={sourceUrl}
                alt="Original portrait"
                className="mx-auto max-h-[620px] w-full rounded-2xl object-contain"
              />
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-[#E7E3DA] bg-white p-8 text-center">
              <p className="font-display text-xl font-semibold text-[#20211F]">
                Private Ephemeral Session
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[#5F5E57]">
                Your session photo was analyzed privately without cloud storage. Select a local
                portrait below to preview hair shades directly inside your browser — the image never
                leaves your device.
              </p>
              <label className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#242521] px-5 py-2.5 text-xs font-semibold text-[#F7F5F0] transition-colors hover:bg-[#2F312B]">
                Select Local Portrait
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      maskCacheRef.current = null;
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
          <div className="space-y-4 rounded-3xl border border-[#E7E3DA] bg-white p-6 shadow-xs">
            {mode === "hair_color" ? (
              <>
                <div className="flex items-center gap-2">
                  <Palette className="h-4 w-4 text-[#737A66]" aria-hidden="true" />
                  <h2 className="font-display text-lg font-semibold text-[#20211F]">
                    Instant Hair Colour Preview
                  </h2>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {HAIR_COLOR_PRESETS.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => setSelectedColor(c.hex)}
                      aria-pressed={selectedColor === c.hex}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                        selectedColor === c.hex
                          ? "border-[#242521] bg-[#242521] text-[#F7F5F0] ring-2 ring-[#B69A70]/35"
                          : "border-[#E7E3DA] bg-[#FCFBF8] text-[#20211F] hover:border-[#B69A70]"
                      }`}
                    >
                      <span
                        className="h-4 w-4 shrink-0 rounded-full border border-white/40 ring-1 ring-black/10"
                        style={{ backgroundColor: c.hex }}
                      />
                      <span className="truncate">{c.name}</span>
                    </button>
                  ))}
                </div>
                <label className="block text-xs font-semibold text-[#20211F]">
                  Tint Intensity: {Math.round(intensity * 100)}%
                  <input
                    type="range"
                    min={0.2}
                    max={0.85}
                    step={0.05}
                    value={intensity}
                    onChange={(e) => setIntensity(Number(e.target.value))}
                    className="mt-1.5 w-full accent-[#242521]"
                  />
                </label>
                <button
                  type="button"
                  disabled={processing || !sourceUrl}
                  onClick={runHairColorPreview}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#242521] px-5 py-3 text-sm font-semibold text-[#F7F5F0] transition-colors hover:bg-[#2F312B] disabled:opacity-50"
                >
                  {processing && <Loader2 className="h-4 w-4 animate-spin text-[#B69A70]" aria-hidden="true" />}
                  {processing ? statusLabel || "Applying Hair Shade..." : "Apply Hair Colour"}
                </button>
                {resultUrl && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setResultUrl(null);
                        setNotice("");
                      }}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-[#E7E3DA] px-3 py-2 text-xs font-semibold text-[#20211F] hover:bg-[#F7F5F0]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      Reset
                    </button>
                    <a
                      href={resultUrl}
                      download={`stylesense-hair-color-${analysisId}.jpg`}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-[#B69A70] bg-[#B69A70]/15 px-3 py-2 text-xs font-semibold text-[#20211F] hover:bg-[#B69A70]/25"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      Download
                    </a>
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Wand2 className="h-4 w-4 text-[#737A66]" aria-hidden="true" />
                    <h2 className="font-display text-lg font-semibold text-[#20211F]">
                      Experimental {mode === "beard" ? "Beard" : "Hairstyle"} Preview
                    </h2>
                  </div>
                  <span className="rounded-full bg-[#B69A70]/20 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#20211F]">
                    Experimental
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-[#5F5E57]">
                  External generative try-on is disabled by default for privacy and zero-budget
                  evaluation unless explicitly enabled and consented per session.
                </p>
                <button
                  type="button"
                  disabled={processing || !sourceUrl}
                  onClick={runGenerativeInpaint}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#242521] px-5 py-3 text-sm font-semibold text-[#F7F5F0] transition-colors hover:bg-[#2F312B] disabled:opacity-50"
                >
                  {processing && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  {processing
                    ? "Requesting Experimental Preview..."
                    : `Try Experimental ${mode} Preview`}
                </button>
              </>
            )}

            {notice && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-xl border border-[#737A66]/30 bg-[#737A66]/10 p-3 text-xs text-[#20211F]"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#737A66]" aria-hidden="true" />
                <span>{notice}</span>
              </div>
            )}
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-[#B69A70] bg-[#B69A70]/15 p-3 text-xs text-[#20211F]"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#8C6A2E]" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <p className="text-[11px] leading-relaxed text-[#5F5E57]">
              <strong className="text-[#20211F]">Advisory:</strong> Virtual previews are visual
              guidance aids; actual salon colour uptake depends on natural pigment and lighting.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
