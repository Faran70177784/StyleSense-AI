"use client";

import type { FaceBoundingBox, FaceQualityChecks, FacialRatios } from "@/lib/face-shape";

export interface ClientVisionExtraction {
  boundingBox: FaceBoundingBox;
  qualityChecks: FaceQualityChecks;
  ratios: FacialRatios;
  segmentationCoverage: number;
  landmarkCount: number;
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

function computeImageMetrics(img: HTMLImageElement): {
  brightnessScore: number;
  sharpnessScore: number;
} {
  const canvas = document.createElement("canvas");
  const sampleW = 128;
  const sampleH = Math.max(1, Math.round((img.naturalHeight / img.naturalWidth) * sampleW));
  canvas.width = sampleW;
  canvas.height = sampleH;
  const ctx = canvas.getContext("2d");
  if (!ctx) return { brightnessScore: 0.5, sharpnessScore: 60 };
  ctx.drawImage(img, 0, 0, sampleW, sampleH);
  const data = ctx.getImageData(0, 0, sampleW, sampleH).data;
  const gray = new Float32Array(sampleW * sampleH);
  let lumSum = 0;
  for (let i = 0, p = 0; i < data.length; i += 4, p += 1) {
    const g = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    gray[p] = g;
    lumSum += g / 255;
  }
  const brightnessScore = Number((lumSum / Math.max(1, gray.length)).toFixed(3));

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

  return { brightnessScore, sharpnessScore };
}

function extractHeadPoseDegrees(matrixData?: number[]): { yawDeg: number; pitchDeg: number } {
  if (!matrixData || matrixData.length < 12) {
    return { yawDeg: 0, pitchDeg: 0 };
  }
  // 4x4 row-major rotation matrix from MediaPipe facialTransformationMatrixes
  const r20 = matrixData[8];
  const r21 = matrixData[9];
  const r22 = matrixData[10];
  const yawRad = Math.asin(Math.min(1, Math.max(-1, -r20)));
  const pitchRad = Math.atan2(r21, r22);
  return {
    yawDeg: Number(((yawRad * 180) / Math.PI).toFixed(1)),
    pitchDeg: Number(((pitchRad * 180) / Math.PI).toFixed(1)),
  };
}

/**
 * Runs Google MediaPipe Face Landmarker (478 landmarks) and Hair Segmenter (hair_segmenter.tflite)
 * locally in the browser via WebAssembly (Apache 2.0, zero API cost).
 */
export async function runClientFaceAndHairVision(
  img: HTMLImageElement
): Promise<ClientVisionExtraction> {
  const { FilesetResolver, FaceLandmarker, ImageSegmenter } = await import(
    "@mediapipe/tasks-vision"
  );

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

  const { brightnessScore, sharpnessScore } = computeImageMetrics(img);
  const w = img.naturalWidth;
  const h = img.naturalHeight;

  let faceResult;
  try {
    faceResult = faceLandmarker.detect(img);
  } finally {
    faceLandmarker.close();
  }

  const faceCount = faceResult.faceLandmarks.length;
  if (faceCount !== 1) {
    return {
      boundingBox: { x: 0, y: 0, width: 0, height: 0 },
      qualityChecks: {
        faceCount,
        yawDeg: 0,
        pitchDeg: 0,
        brightnessScore,
        sharpnessScore,
        imageWidth: w,
        imageHeight: h,
        faceBoxCoverage: 0,
      },
      ratios: { lengthToWidth: 1.4, foreheadToJaw: 1.1, cheekboneToJaw: 1.15, chinAngleDeg: 118 },
      segmentationCoverage: 0,
      landmarkCount: 0,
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

  // Standard MediaPipe 468/478 anatomical anchors:
  // 10 = top forehead, 152 = chin tip (menton)
  // 103 & 332 = left/right forehead temples
  // 234 & 454 = left/right zygomatic cheekbones
  // 172 & 397 = left/right jaw angles (gonion)
  const faceHeight = distance2D(lm[10], lm[152], w, h);
  const foreheadWidth = distance2D(lm[103], lm[332], w, h);
  const cheekboneWidth = distance2D(lm[234], lm[454], w, h);
  const jawWidth = distance2D(lm[172], lm[397], w, h);
  const chinAngleDeg = angleDeg(lm[172], lm[152], lm[397], w, h);

  const ratios: FacialRatios = {
    lengthToWidth: Number((faceHeight / Math.max(1, cheekboneWidth)).toFixed(3)),
    foreheadToJaw: Number((foreheadWidth / Math.max(1, jawWidth)).toFixed(3)),
    cheekboneToJaw: Number((cheekboneWidth / Math.max(1, jawWidth)).toFixed(3)),
    chinAngleDeg: Number(chinAngleDeg.toFixed(1)),
  };

  const matrix = faceResult.facialTransformationMatrixes?.[0]?.data;
  const { yawDeg, pitchDeg } = extractHeadPoseDegrees(matrix ? Array.from(matrix) : undefined);

  // Run Hair Segmenter (hair_segmenter.tflite)
  let segmentationCoverage = 0;
  try {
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
      const segResult = segmenter.segment(img);
      const hairMask = segResult.confidenceMasks?.[1];
      if (hairMask) {
        const arr = hairMask.getAsFloat32Array();
        let hairPixels = 0;
        for (let i = 0; i < arr.length; i++) {
          if (arr[i] > 0.5) hairPixels += 1;
        }
        segmentationCoverage = Number((hairPixels / Math.max(1, arr.length)).toFixed(3));
      }
      segResult.close();
    } finally {
      segmenter.close();
    }
  } catch (err) {
    console.warn("MediaPipe hair segmenter unavailable, continuing with coverage=0:", err);
  }

  return {
    boundingBox,
    qualityChecks: {
      faceCount: 1,
      yawDeg,
      pitchDeg,
      brightnessScore,
      sharpnessScore,
      imageWidth: w,
      imageHeight: h,
      faceBoxCoverage: Number((boundingBox.width * boundingBox.height).toFixed(4)),
    },
    ratios,
    segmentationCoverage,
    landmarkCount: lm.length,
  };
}
