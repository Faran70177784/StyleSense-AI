"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Camera, CameraOff, Eye, Loader2, Sparkles } from "lucide-react";

interface LiveOnFaceMirrorProps {
  sourceUrl: string | null;
  hairstyleName: string;
  beardName: string;
  mustacheStyle: string;
  tintHex: string;
  fitBadge?: string;
}

interface LandmarkPoint {
  x: number;
  y: number;
}

const JAW_INDICES = [234, 93, 132, 58, 172, 136, 150, 149, 176, 148, 152, 377, 400, 378, 379, 365, 397, 288, 361, 323, 454];
const UPPER_LIP_INDICES = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291];
const FOREHEAD_INDICES = [10, 338, 297, 332, 284, 251, 389, 127, 162, 21, 54, 103, 67, 109];

function drawOverlayGuides(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  landmarks: LandmarkPoint[] | null,
  opts: {
    hairstyleName: string;
    beardName: string;
    mustacheStyle: string;
    tintHex: string;
    mirrored?: boolean;
  }
) {
  if (!landmarks || landmarks.length < 460) return;

  const px = (pt: LandmarkPoint) => (opts.mirrored ? (1 - pt.x) * w : pt.x * w);
  const py = (pt: LandmarkPoint) => pt.y * h;

  ctx.save();

  // 1. Hairline / Crown & Temple Fade Guide
  const crown = landmarks[10];
  const leftTemple = landmarks[127];
  const rightTemple = landmarks[356];
  if (crown && leftTemple && rightTemple) {
    ctx.strokeStyle = opts.tintHex ? opts.tintHex : "rgba(215, 190, 150, 0.85)";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    FOREHEAD_INDICES.forEach((idx, i) => {
      const pt = landmarks[idx];
      if (!pt) return;
      if (i === 0) ctx.moveTo(px(pt), Math.max(8, py(pt) - h * 0.04));
      else ctx.lineTo(px(pt), Math.max(8, py(pt) - h * 0.04));
    });
    ctx.stroke();
    ctx.setLineDash([]);

    // Temple fade markers
    for (const temple of [leftTemple, rightTemple]) {
      ctx.fillStyle = "rgba(215, 190, 150, 0.92)";
      ctx.beginPath();
      ctx.arc(px(temple), py(temple), 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 2. Beard Jaw-Contour Placement Guide (when beard !== Clean-Shaven)
  const hasBeard = opts.beardName && opts.beardName.toLowerCase() !== "clean-shaven";
  if (hasBeard) {
    ctx.strokeStyle = "rgba(215, 190, 150, 0.85)";
    ctx.fillStyle = "rgba(30, 31, 28, 0.28)";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    JAW_INDICES.forEach((idx, i) => {
      const pt = landmarks[idx];
      if (!pt) return;
      if (i === 0) ctx.moveTo(px(pt), py(pt));
      else ctx.lineTo(px(pt), py(pt));
    });
    ctx.stroke();
  }

  // 3. Mustache Upper-Lip Placement Guide (when mustache !== Clean-Shaven)
  const hasMustache = opts.mustacheStyle && opts.mustacheStyle.toLowerCase() !== "clean-shaven";
  if (hasMustache) {
    ctx.strokeStyle = "rgba(229, 207, 169, 0.95)";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    UPPER_LIP_INDICES.forEach((idx, i) => {
      const pt = landmarks[idx];
      if (!pt) return;
      const yOffset = -Math.max(3, h * 0.012);
      if (i === 0) ctx.moveTo(px(pt), py(pt) + yOffset);
      else ctx.lineTo(px(pt), py(pt) + yOffset);
    });
    ctx.stroke();
  }

  // 4. Compact HUD label pill
  const label = `${opts.hairstyleName} · ${hasBeard ? opts.beardName : "Clean-Shaven"}${
    hasMustache ? ` · ${opts.mustacheStyle}` : ""
  }`;
  ctx.font = "600 12px system-ui, -apple-system, sans-serif";
  const textW = Math.min(w - 32, ctx.measureText(label).width + 20);
  ctx.fillStyle = "rgba(24, 25, 23, 0.82)";
  ctx.fillRect(12, h - 38, textW, 26);
  ctx.fillStyle = "#E5CFA9";
  ctx.fillText(label.slice(0, 60), 22, h - 21);

  ctx.restore();
}

export function LiveOnFaceMirror({
  sourceUrl,
  hairstyleName,
  beardName,
  mustacheStyle,
  tintHex,
  fitBadge,
}: LiveOnFaceMirrorProps) {
  const [mode, setMode] = useState<"portrait" | "camera">("portrait");
  const [status, setStatus] = useState("Ready for instant on-device preview.");
  const [loading, setLoading] = useState(false);
  const [camError, setCamError] = useState("");
  const [landmarksReady, setLandmarksReady] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const portraitLandmarksRef = useRef<{ url: string; points: LandmarkPoint[] | null } | null>(null);
  const portraitImgRef = useRef<HTMLImageElement | null>(null);

  const stopCamera = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  // Portrait Mode: draw portrait + cached 478 MediaPipe landmarks + live guides
  useEffect(() => {
    if (mode !== "portrait" || !sourceUrl || !canvasRef.current) return;
    let active = true;

    async function renderPortrait() {
      if (!sourceUrl || !canvasRef.current) return;
      setLoading(true);
      setCamError("");
      try {
        let img = portraitImgRef.current;
        if (!img || img.src !== sourceUrl) {
          img = new Image();
          img.crossOrigin = "anonymous";
          await new Promise<void>((resolve, reject) => {
            img!.onload = () => resolve();
            img!.onerror = () => reject(new Error("Unable to load portrait for live canvas."));
            img!.src = sourceUrl;
          });
          portraitImgRef.current = img;
        }
        if (!active || !canvasRef.current) return;

        const maxW = 540;
        const scale = Math.min(1, maxW / Math.max(1, img.naturalWidth));
        const w = Math.max(240, Math.round(img.naturalWidth * scale));
        const h = Math.max(240, Math.round(img.naturalHeight * scale));
        const canvas = canvasRef.current;
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        ctx.drawImage(img, 0, 0, w, h);

        // Soft top-region hair tone preview tint if user chose a shade
        if (tintHex) {
          ctx.save();
          ctx.globalCompositeOperation = "soft-light";
          ctx.fillStyle = tintHex;
          ctx.globalAlpha = 0.22;
          ctx.fillRect(0, 0, w, Math.round(h * 0.42));
          ctx.restore();
        }

        let points: LandmarkPoint[] | null = null;
        if (portraitLandmarksRef.current?.url === sourceUrl) {
          points = portraitLandmarksRef.current.points;
        } else {
          setStatus("Extracting 478 MediaPipe landmarks locally...");
          try {
            const { FilesetResolver, FaceLandmarker } = await import("@mediapipe/tasks-vision");
            const fileset = await FilesetResolver.forVisionTasks(
              "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm"
            );
            const landmarker = await FaceLandmarker.createFromOptions(fileset, {
              baseOptions: {
                modelAssetPath:
                  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
              },
              runningMode: "IMAGE",
              numFaces: 1,
            });
            const res = landmarker.detect(canvas);
            points = res.faceLandmarks?.[0] ?? null;
            landmarker.close();
          } catch {
            points = null;
          }
          portraitLandmarksRef.current = { url: sourceUrl, points };
        }

        if (!active) return;
        setLandmarksReady(Boolean(points));
        drawOverlayGuides(ctx, w, h, points, {
          hairstyleName,
          beardName,
          mustacheStyle,
          tintHex,
        });
        setStatus(
          points
            ? "478-landmark hairline, fade & facial-hair guides active locally (0 quota)."
            : "Portrait loaded in live canvas (0 quota)."
        );
      } catch (err) {
        if (active) setCamError(err instanceof Error ? err.message : "Live portrait preview error.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void renderPortrait();
    return () => {
      active = false;
    };
  }, [mode, sourceUrl, hairstyleName, beardName, mustacheStyle, tintHex]);

  // Camera Mode: getUserMedia + MediaPipe VIDEO FaceLandmarker loop
  useEffect(() => {
    if (mode !== "camera") {
      stopCamera();
      return;
    }

    let active = true;
    let landmarkerRef: { detectForVideo: (v: HTMLVideoElement, ts: number) => { faceLandmarks?: LandmarkPoint[][] }; close: () => void } | null = null;

    async function startCamera() {
      setLoading(true);
      setCamError("");
      setStatus("Requesting browser camera permission...");
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error("Camera access is not supported in this browser.");
        }
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false,
        });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();

        try {
          const { FilesetResolver, FaceLandmarker } = await import("@mediapipe/tasks-vision");
          const fileset = await FilesetResolver.forVisionTasks(
            "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm"
          );
          landmarkerRef = await FaceLandmarker.createFromOptions(fileset, {
            baseOptions: {
              modelAssetPath:
                "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
            },
            runningMode: "VIDEO",
            numFaces: 1,
          });
        } catch {
          landmarkerRef = null;
        }

        setLoading(false);
        setStatus("Live camera mirror active — 100% on-device (never uploaded).");

        const loop = () => {
          if (!active || !videoRef.current || !canvasRef.current) return;
          const v = videoRef.current;
          const c = canvasRef.current;
          if (v.readyState >= 2) {
            const w = v.videoWidth || 640;
            const h = v.videoHeight || 480;
            if (c.width !== w || c.height !== h) {
              c.width = w;
              c.height = h;
            }
            const ctx = c.getContext("2d");
            if (ctx) {
              ctx.save();
              ctx.translate(w, 0);
              ctx.scale(-1, 1);
              ctx.drawImage(v, 0, 0, w, h);
              ctx.restore();

              let pts: LandmarkPoint[] | null = null;
              if (landmarkerRef) {
                try {
                  const res = landmarkerRef.detectForVideo(v, performance.now());
                  pts = res.faceLandmarks?.[0] ?? null;
                } catch {
                  pts = null;
                }
              }
              drawOverlayGuides(ctx, w, h, pts, {
                hairstyleName,
                beardName,
                mustacheStyle,
                tintHex,
                mirrored: true,
              });
            }
          }
          rafRef.current = requestAnimationFrame(loop);
        };
        rafRef.current = requestAnimationFrame(loop);
      } catch (err) {
        if (active) {
          setLoading(false);
          setCamError(
            err instanceof Error
              ? err.message
              : "Camera permission denied. Switching back to portrait mode."
          );
          setMode("portrait");
        }
      }
    }

    void startCamera();
    return () => {
      active = false;
      stopCamera();
      try {
        landmarkerRef?.close();
      } catch {}
    };
  }, [mode, hairstyleName, beardName, mustacheStyle, tintHex]);

  return (
    <div className="space-y-3 rounded-3xl border border-[#32342E] bg-[#1A1B18] p-4 text-[#F7F5F0] shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B69A70]/20 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#E5CFA9]">
            <Eye className="h-3 w-3" aria-hidden="true" />
            Instant Live Preview (On-Device · 0 Quota)
          </span>
          {fitBadge && (
            <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[10px] font-semibold text-[#D7D2C7]">
              {fitBadge}
            </span>
          )}
        </div>

        <div className="inline-flex gap-1 rounded-full border border-white/15 bg-[#242621] p-1 text-[11px]">
          <button
            type="button"
            onClick={() => setMode("portrait")}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-semibold transition ${
              mode === "portrait" ? "bg-[#D7BE96] text-[#181917]" : "text-[#C9C5BC] hover:text-white"
            }`}
          >
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            Portrait
          </button>
          <button
            type="button"
            onClick={() => setMode(mode === "camera" ? "portrait" : "camera")}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-semibold transition ${
              mode === "camera" ? "bg-[#D7BE96] text-[#181917]" : "text-[#C9C5BC] hover:text-white"
            }`}
          >
            {mode === "camera" ? (
              <>
                <CameraOff className="h-3 w-3" aria-hidden="true" />
                Stop Camera
              </>
            ) : (
              <>
                <Camera className="h-3 w-3" aria-hidden="true" />
                Live Camera
              </>
            )}
          </button>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-black/50">
        <video ref={videoRef} playsInline muted className="hidden" />
        <canvas
          ref={canvasRef}
          data-testid="live-mirror-canvas"
          className="mx-auto max-h-[480px] w-full object-contain"
        />
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/55">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#1E1F1C] px-4 py-2 text-xs font-semibold text-[#E5CFA9]">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              {status}
            </span>
          </div>
        )}
      </div>

      {camError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-950/50 px-3 py-2 text-xs text-amber-200"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {camError}
        </div>
      )}

      <p className="text-[11px] text-[#B8B4AA]">
        {status}{" "}
        {landmarksReady
          ? "Click \"Render Photorealistic AI Look (FLUX.2)\" for full 3D hair & facial hair synthesis."
          : ""}
      </p>
    </div>
  );
}
