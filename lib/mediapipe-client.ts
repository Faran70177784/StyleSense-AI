"use client";

import {
  aggregateStableFrames,
  type FaceBoundingBox,
  type FaceQualityChecks,
  type FacialRatios,
  type MultiFrameSample,
} from "@/lib/face-shape";

export interface ClientVisionExtraction {
  boundingBox: FaceBoundingBox;
  qualityChecks: FaceQualityChecks;
  ratios: FacialRatios;
  segmentationCoverage: number;
  landmarkCount: number;
  framesAveraged?: number;
  framesDiscarded?: number;
}

const WASM_CDN = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm";
const FACE_LANDMARKER_MODEL =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
const HAIR_SEGMENTER_MODEL =
  "https://storage.googleapis.com/mediapipe-models/image_segmenter/hair_segmenter/float32/latest/hair_segmenter.tflite";

function distance2D(
  a: { x: number; y: number },
  b: { x: number; y: number },
  w: number,
  h: number
): number {
  const dx = (a.x - b.x) * w;
  const dy = (a.y - b.y) * h;
  return Math.hypot(dx, dy);
}

function angleDeg(
  a: { x: number; y: number },
  vertex: { x: number; y: number },
  c: { x: number; y: number },
  w: number,
  h: number
): number {
  const v1x = (a.x - vertex.x) * w;
  const v1y = (a.y - vertex.y) * h;
  const v2x = (c.x - vertex.x) * w;
  const v2y = (c.y - vertex.y) * h;
  const dot = v1x * v2x + v1y * v2y;
  const mag = Math.hypot(v1x, v1y) * Math.hypot(v2x, v2y);
  if (mag === 0) return 120;
  const cos = Math.min(1, Math.max(-1, dot / mag));
  return (Math.acos(cos) * 180) / Math.PI;
}

function computeCanvasMetrics(
  source: HTMLImageElement | HTMLCanvasElement,
  srcW: number,
  srcH: number,
  faceBox?: FaceBoundingBox
): {
  brightnessScore: number;
  contrastScore: number;
  sharpnessScore: number;
} {
  const canvas = document.createElement("canvas");
  const sampleW = 128;
  const sampleH = Math.max(1, Math.round((srcH / Math.max(1, srcW)) * sampleW));
  canvas.width = sampleW;
  canvas.height = sampleH;
  const ctx = canvas.getContext("2d");
  if (!ctx) return { brightnessScore: 0.5, contrastScore: 0.18, sharpnessScore: 60 };
  ctx.drawImage(source, 0, 0, sampleW, sampleH);
  const data = ctx.getImageData(0, 0, sampleW, sampleH).data;
  const gray = new Float32Array(sampleW * sampleH);

  // Sample brightness & contrast primarily inside the face bounding box when available
  const x0 = faceBox ? Math.max(0, Math.floor(faceBox.x * sampleW)) : 0;
  const y0 = faceBox ? Math.max(0, Math.floor(faceBox.y * sampleH)) : 0;
  const x1 = faceBox ? Math.min(sampleW, Math.ceil((faceBox.x + faceBox.width) * sampleW)) : sampleW;
  const y1 = faceBox ? Math.min(sampleH, Math.ceil((faceBox.y + faceBox.height) * sampleH)) : sampleH;

  let lumSum = 0;
  let lumSqSum = 0;
  let regionCount = 0;

  for (let y = 0; y < sampleH; y += 1) {
    for (let x = 0; x < sampleW; x += 1) {
      const p = y * sampleW + x;
      const i = p * 4;
      const g = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      gray[p] = g;
      if (x >= x0 && x < x1 && y >= y0 && y < y1) {
        const norm = g / 255;
        lumSum += norm;
        lumSqSum += norm * norm;
        regionCount += 1;
      }
    }
  }

  const denom = Math.max(1, regionCount);
  const meanLum = lumSum / denom;
  const varianceLum = Math.max(0, lumSqSum / denom - meanLum * meanLum);
  const brightnessScore = Number(meanLum.toFixed(3));
  const contrastScore = Number(Math.sqrt(varianceLum).toFixed(3));

  // Discrete 4-neighbor Laplacian variance as a fast blur heuristic
  let lapSum = 0;
  let lapSqSum = 0;
  let count = 0;
  for (let y = 1; y < sampleH - 1; y += 1) {
    for (let x = 1; x < sampleW - 1; x += 1) {
      const idx = y * sampleW + x;
      const lap =
        gray[idx - 1] + gray[idx + 1] + gray[idx - sampleW] + gray[idx + sampleW] - 4 * gray[idx];
      lapSum += lap;
      lapSqSum += lap * lap;
      count += 1;
    }
  }
  const mean = lapSum / Math.max(1, count);
  const variance = lapSqSum / Math.max(1, count) - mean * mean;
  const sharpnessScore = Number(Math.max(0, variance).toFixed(1));

  return { brightnessScore, contrastScore, sharpnessScore };
}

function extractHeadPoseDegrees(
  matrixData?: number[],
  lm?: Array<{ x: number; y: number }>,
  w = 1,
  h = 1
): { yawDeg: number; pitchDeg: number; rollDeg: number } {
  // Fallback eye-line roll estimate if transformation matrix is absent
  let fallbackRoll = 0;
  if (lm && lm[33] && lm[263]) {
    const dy = (lm[263].y - lm[33].y) * h;
    const dx = (lm[263].x - lm[33].x) * w;
    fallbackRoll = Number(((Math.atan2(dy, dx) * 180) / Math.PI).toFixed(1));
  }
  if (!matrixData || matrixData.length < 12) {
    return { yawDeg: 0, pitchDeg: 0, rollDeg: fallbackRoll };
  }
  // 4x4 row-major rotation matrix from MediaPipe facialTransformationMatrixes
  const r00 = matrixData[0];
  const r10 = matrixData[4];
  const r20 = matrixData[8];
  const r21 = matrixData[9];
  const r22 = matrixData[10];
  const yawRad = Math.asin(Math.min(1, Math.max(-1, -r20)));
  const pitchRad = Math.atan2(r21, r22);
  const rollRad = Math.atan2(r10, r00);
  return {
    yawDeg: Number(((yawRad * 180) / Math.PI).toFixed(1)),
    pitchDeg: Number(((pitchRad * 180) / Math.PI).toFixed(1)),
    rollDeg: Number(((rollRad * 180) / Math.PI).toFixed(1)),
  };
}

function extractSingleFrameSample(
  source: HTMLImageElement | HTMLCanvasElement,
  w: number,
  h: number,
  faceResult: {
    faceLandmarks: Array<Array<{ x: number; y: number }>>;
    facialTransformationMatrixes?: Array<{ data: Float32Array | number[] }>;
  }
): { sample: MultiFrameSample; landmarkCount: number } {
  const faceCount = faceResult.faceLandmarks.length;
  if (faceCount !== 1) {
    const metrics = computeCanvasMetrics(source, w, h);
    return {
      landmarkCount: 0,
      sample: {
        boundingBox: { x: 0, y: 0, width: 0, height: 0 },
        qualityChecks: {
          faceCount,
          yawDeg: 0,
          pitchDeg: 0,
          rollDeg: 0,
          brightnessScore: metrics.brightnessScore,
          contrastScore: metrics.contrastScore,
          sharpnessScore: metrics.sharpnessScore,
          imageWidth: w,
          imageHeight: h,
          faceBoxCoverage: 0,
        },
        ratios: {
          lengthToWidth: 1.4,
          foreheadToJaw: 1.1,
          cheekboneToJaw: 1.15,
          chinAngleDeg: 118,
          jawTaper: 1.125,
          chinSharpness: 0.64,
        },
      },
    };
  }

  const lm = faceResult.faceLandmarks[0];
  let minX = 1,
    minY = 1,
    maxX = 0,
    maxY = 0;
  for (const pt of lm) {
    if (pt.x < minX) minX = pt.x;
    if (pt.y < minY) minY = pt.y;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.y > maxY) maxY = pt.y;
  }

  const boundingBox: FaceBoundingBox = {
    x: Number(Math.max(0, minX).toFixed(4)),
    y: Number(Math.max(0, minY).toFixed(4)),
    width: Number(Math.min(1, maxX - minX).toFixed(4)),
    height: Number(Math.min(1, maxY - minY).toFixed(4)),
  };

  const metrics = computeCanvasMetrics(source, w, h, boundingBox);

  // Standard MediaPipe 468/478 anatomical anchors:
  // 10 = top forehead, 152 = chin tip (menton)
  // 103 & 332 = left/right forehead temples
  // 234 & 454 = left/right zygomatic cheekbones
  // 172 & 397 = left/right jaw angles (gonion)
  // 61 & 291 = left/right mouth corners (expression stability check)
  const faceHeight = distance2D(lm[10], lm[152], w, h);
  const foreheadWidth = distance2D(lm[103], lm[332], w, h);
  const cheekboneWidth = distance2D(lm[234], lm[454], w, h);
  const jawWidth = distance2D(lm[172], lm[397], w, h);
  const mouthWidth = lm[61] && lm[291] ? distance2D(lm[61], lm[291], w, h) : jawWidth * 0.38;
  const chinAngleDeg = angleDeg(lm[172], lm[152], lm[397], w, h);

  const lengthToWidth = Number((faceHeight / Math.max(1, cheekboneWidth)).toFixed(3));
  const foreheadToJaw = Number((foreheadWidth / Math.max(1, jawWidth)).toFixed(3));
  const cheekboneToJaw = Number((cheekboneWidth / Math.max(1, jawWidth)).toFixed(3));
  const jawTaper = Number(((foreheadToJaw + cheekboneToJaw) / 2).toFixed(3));
  const chinSharpness = Number(((150 - chinAngleDeg) / 50).toFixed(3));
  const expressionSmileRatio = Number((mouthWidth / Math.max(1, jawWidth)).toFixed(3));

  const matrix = faceResult.facialTransformationMatrixes?.[0]?.data;
  const { yawDeg, pitchDeg, rollDeg } = extractHeadPoseDegrees(
    matrix ? Array.from(matrix) : undefined,
    lm,
    w,
    h
  );

  return {
    landmarkCount: lm.length,
    sample: {
      boundingBox,
      qualityChecks: {
        faceCount: 1,
        yawDeg,
        pitchDeg,
        rollDeg,
        brightnessScore: metrics.brightnessScore,
        contrastScore: metrics.contrastScore,
        sharpnessScore: metrics.sharpnessScore,
        imageWidth: w,
        imageHeight: h,
        faceBoxCoverage: Number((boundingBox.width * boundingBox.height).toFixed(4)),
        expressionSmileRatio,
      },
      ratios: {
        lengthToWidth,
        foreheadToJaw,
        cheekboneToJaw,
        chinAngleDeg: Number(chinAngleDeg.toFixed(1)),
        jawTaper,
        chinSharpness,
      },
    },
  };
}

async function runHairSegmentationCoverage(
  vision: Awaited<ReturnType<(typeof import("@mediapipe/tasks-vision"))["FilesetResolver"]["forVisionTasks"]>>,
  source: HTMLImageElement | HTMLCanvasElement
): Promise<number> {
  try {
    const { ImageSegmenter } = await import("@mediapipe/tasks-vision");
    const segmenter = await ImageSegmenter.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: HAIR_SEGMENTER_MODEL,
        delegate: "CPU",
      },
      runningMode: "IMAGE",
      outputConfidenceMasks: true,
      outputCategoryMask: false,
    });
    try {
      const segResult = segmenter.segment(source);
      const hairMask = segResult.confidenceMasks?.[1];
      let coverage = 0;
      if (hairMask) {
        const arr = hairMask.getAsFloat32Array();
        let hairPixels = 0;
        for (let i = 0; i < arr.length; i++) {
          if (arr[i] > 0.5) hairPixels += 1;
        }
        coverage = Number((hairPixels / Math.max(1, arr.length)).toFixed(3));
      }
      segResult.close();
      return coverage;
    } finally {
      segmenter.close();
    }
  } catch (err) {
    console.warn("MediaPipe hair segmenter unavailable, continuing with coverage=0:", err);
    return 0;
  }
}

/**
 * Runs Google MediaPipe Face Landmarker (478 landmarks) and Hair Segmenter (hair_segmenter.tflite)
 * locally in the browser via WebAssembly (Apache 2.0, zero API cost).
 */
export async function runClientFaceAndHairVision(
  img: HTMLImageElement
): Promise<ClientVisionExtraction> {
  const { FilesetResolver, FaceLandmarker } = await import("@mediapipe/tasks-vision");
  const vision = await FilesetResolver.forVisionTasks(WASM_CDN);

  const faceLandmarker = await FaceLandmarker.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath: FACE_LANDMARKER_MODEL,
      delegate: "CPU",
    },
    runningMode: "IMAGE",
    numFaces: 2,
    outputFacialTransformationMatrixes: true,
  });

  const w = img.naturalWidth;
  const h = img.naturalHeight;

  let faceResult;
  try {
    faceResult = faceLandmarker.detect(img);
  } finally {
    faceLandmarker.close();
  }

  const { sample, landmarkCount } = extractSingleFrameSample(img, w, h, faceResult);
  if (sample.qualityChecks.faceCount !== 1) {
    return {
      ...sample,
      segmentationCoverage: 0,
      landmarkCount: 0,
      framesAveraged: 1,
      framesDiscarded: 0,
    };
  }

  const segmentationCoverage = await runHairSegmentationCoverage(vision, img);
  return {
    ...sample,
    segmentationCoverage,
    landmarkCount,
    framesAveraged: 1,
    framesDiscarded: 0,
  };
}

/**
 * Captures 6–8 consecutive frames from a live camera stream, averages MediaPipe 468-landmark
 * measurements across stable inlier frames (discarding movement/smile outliers), and returns
 * both the stabilized vision extraction and the sharpest representative portrait file.
 */
export async function captureStabilizedCameraVision(
  video: HTMLVideoElement,
  targetFrames = 6,
  onProgress?: (captured: number, total: number) => void
): Promise<{
  file: File;
  vision: ClientVisionExtraction;
}> {
  const { FilesetResolver, FaceLandmarker } = await import("@mediapipe/tasks-vision");
  const visionResolver = await FilesetResolver.forVisionTasks(WASM_CDN);

  const faceLandmarker = await FaceLandmarker.createFromOptions(visionResolver, {
    baseOptions: {
      modelAssetPath: FACE_LANDMARKER_MODEL,
      delegate: "CPU",
    },
    runningMode: "IMAGE",
    numFaces: 2,
    outputFacialTransformationMatrixes: true,
  });

  const frameCount = Math.max(5, Math.min(8, targetFrames));
  const canvases: HTMLCanvasElement[] = [];
  const samples: MultiFrameSample[] = [];
  let maxLandmarks = 0;

  try {
    const w = video.videoWidth || 720;
    const h = video.videoHeight || 720;
    for (let i = 0; i < frameCount; i += 1) {
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(video, 0, 0, w, h);
        const faceResult = faceLandmarker.detect(canvas);
        const { sample, landmarkCount } = extractSingleFrameSample(canvas, w, h, faceResult);
        canvases.push(canvas);
        samples.push(sample);
        if (landmarkCount > maxLandmarks) maxLandmarks = landmarkCount;
      }
      onProgress?.(i + 1, frameCount);
      if (i < frameCount - 1) {
        await new Promise((r) => setTimeout(r, 150));
      }
    }
  } finally {
    faceLandmarker.close();
  }

  if (samples.length === 0) {
    throw new Error("Unable to capture frames from camera stream.");
  }

  const aggregated = aggregateStableFrames(samples);
  const repCanvas = canvases[aggregated.representativeIndex] ?? canvases[0];
  const repSample = samples[aggregated.representativeIndex] ?? samples[0];
  const segmentationCoverage =
    aggregated.averagedQualityChecks.faceCount === 1
      ? await runHairSegmentationCoverage(visionResolver, repCanvas)
      : 0;

  const file = await new Promise<File>((resolve, reject) => {
    repCanvas.toBlob(
      (blob) => {
        if (!blob) return reject(new Error("Could not encode captured portrait."));
        resolve(new File([blob], "stabilized-camera-portrait.jpg", { type: "image/jpeg" }));
      },
      "image/jpeg",
      0.9
    );
  });

  return {
    file,
    vision: {
      boundingBox: repSample.boundingBox,
      qualityChecks: aggregated.averagedQualityChecks,
      ratios: aggregated.averagedRatios,
      segmentationCoverage,
      landmarkCount: maxLandmarks,
      framesAveraged: aggregated.framesUsed,
      framesDiscarded: aggregated.framesDiscarded,
    },
  };
}
