"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  BookmarkPlus,
  Check,
  CheckCircle2,
  ClipboardList,
  Download,
  Eye,
  Info,
  Loader2,
  MessageSquareQuote,
  Palette,
  RotateCcw,
  Scissors,
  Search,
  ShieldCheck,
  Sliders,
  Sparkles,
  Star,
  Wand2,
  X,
} from "lucide-react";
import { buildBarberExecutionBlueprint, evaluateManualComboFit } from "@/lib/recommender";
import { getRecommendedMustacheForBeard, MUSTACHE_STYLE_OPTIONS } from "@/lib/mustache-options";
import { BeforeAfterSlider } from "@/components/tryon/BeforeAfterSlider";
import { LiveOnFaceMirror } from "@/components/tryon/LiveOnFaceMirror";
import { AnalysisStepper } from "@/components/ui/AnalysisStepper";
import { BarberCardModal, type BarberCardStyle } from "@/components/ui/BarberCardModal";
import type { IBarberSpec } from "@/models/Style";

const HAIR_COLOR_PRESETS = [
  { name: "Natural Tone Preserve", hex: "" },
  { name: "Rich Espresso", hex: "#2b1b17" },
  { name: "Warm Chestnut", hex: "#6f3e26" },
  { name: "Honey Blonde", hex: "#c89d54" },
  { name: "Ash Brown", hex: "#5c5346" },
  { name: "Copper Auburn", hex: "#9c3d1e" },
];

interface CatalogueStyleItem {
  _id: string;
  slug: string;
  name: string;
  category: "men_hair" | "women_hair" | "beard";
  description: string;
  referenceImageUrl: string;
  maintenanceLevel: string;
  suitableFaceShapes?: string[];
  suitableTextures?: string[];
  suitableDensities?: string[];
  barberSpec: IBarberSpec;
}

interface SessionDetailsPayload {
  session: {
    id: string;
    sourceImageUrl: string | null;
    confirmedFaceShape: string | null;
    topStyleName: string | null;
  };
  hairAnalysis?: {
    userConfirmed?: {
      hairTexture?: string;
      hairLength?: string;
      hairDensity?: string;
    };
    aiEstimates?: {
      hairTexture?: string;
      hairLength?: string;
      hairDensity?: string;
      currentColor?: string;
    };
  } | null;
  recommendations?: Array<{
    type?: string;
    recommendationType?: string;
    items: Array<{
      styleId?: { _id?: string; name?: string; slug?: string } | string;
      rank: number;
    }>;
  }>;
}

interface TryOnCapabilitiesPayload {
  externalEnabled: boolean;
  providerConfigured: boolean;
  activeProviderName: "cloudflare-flux2-klein-4b" | "replicate-instantid" | "fal-flux-dev" | null;
  activeModelName: string | null;
  dailyLimit: number;
  dailyUsed: number;
  remainingToday: number;
  hasExternalConsentForSession: boolean;
  hasStorageConsentForSession: boolean;
}

interface CachedHairMask {
  sourceUrl: string;
  width: number;
  height: number;
  basePixels: Uint8ClampedArray;
  maskArr: Float32Array;
  maskW: number;
  maskH: number;
}

interface CelebrityTryOnRef {
  slug: string;
  name: string;
  genderFocus: "mens" | "womens" | "all";
  imageUrl: string;
  imageAttribution: {
    author: string;
    license: string;
    sourceUrl: string;
  };
  hairStyleName: string;
  hairLengthSize: string;
  hairSilhouette: string;
  beardStyle: string;
  mustacheStyle: string;
  hairColorTone: string;
  barberBlueprint: {
    clipperGuards: string;
    topScissorTechnique: string;
    hairlineNapeDetails: string;
    beardMustacheTrim: string;
    stylingProducts: string;
    readThisToBarber: string;
  };
}

interface GeneratedResultMeta {
  tryOnJobId?: string;
  hairstyleId?: string;
  hairstyleName: string;
  beardId?: string | null;
  beardName: string;
  mustacheStyle?: string;
  selectionMode?: "auto" | "manual";
  fitScore?: number;
  fitBadge?: string;
  celebritySlug?: string | null;
  celebrityName?: string | null;
  multiReference?: boolean;
  toneName?: string;
  effectSummary?: string;
  isLiveGenerative: boolean;
  provider:
    | "mediapipe-mask-recolor"
    | "mediapipe-on-device-composite"
    | "cloudflare-flux2-klein-4b"
    | "replicate-instantid"
    | "fal-flux-dev";
  modelUsed: string;
  prompt: string;
}

interface LookSlotResult {
  url: string;
  meta: GeneratedResultMeta;
  barberSpec: IBarberSpec;
  referenceImageUrl: string;
  maintenanceLevel: string;
}

interface LookSlotConfig {
  hairstyleId: string;
  beardId: string;
  toneHex: string;
  customNotes: string;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / Math.max(1e-5, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

async function compressUrlToLookbookJpeg(url: string): Promise<string> {
  const img = new Image();
  img.crossOrigin = "anonymous";
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("Unable to prepare lookbook thumbnail."));
    img.src = url;
  });

  const maxDim = 448;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(128, Math.round(img.naturalWidth * scale));
  const h = Math.max(128, Math.round(img.naturalHeight * scale));
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable.");
  ctx.drawImage(img, 0, 0, w, h);
  return c.toDataURL("image/jpeg", 0.78);
}

export default function VirtualTryOnPage() {
  const params = useParams<{ analysisId: string }>();
  const searchParams = useSearchParams();
  const analysisId = params.analysisId;
  const initialStyleId = searchParams.get("styleId") || "";
  const initialBeardIdQuery = searchParams.get("beardId") || "";
  const initialModeQuery = searchParams.get("mode");
  const initialCelebritySlug = searchParams.get("celebrity") || "";
  const compareQuery = searchParams.get("compare") === "1" || initialModeQuery === "manual";
  const lookAQuery = searchParams.get("lookA") || "";
  const lookBQuery = searchParams.get("lookB") || "";
  const rawType = searchParams.get("type");
  const initialTab: "studio" | "hair_color" =
    rawType === "hair_color" ? "hair_color" : "studio";

  const [tab, setTab] = useState<"studio" | "hair_color">(initialTab);
  const [selectionMode, setSelectionMode] = useState<"auto" | "manual">(
    initialModeQuery === "auto" ? "auto" : "manual"
  );
  const [liveMirrorOpen, setLiveMirrorOpen] = useState<boolean>(false);
  const [styleSearch, setStyleSearch] = useState<string>("");
  const [styleCategoryFilter, setStyleCategoryFilter] = useState<"all" | "men_hair" | "women_hair">("all");
  const [compareMode, setCompareMode] = useState<boolean>(compareQuery);
  const [activeSlot, setActiveSlot] = useState<"A" | "B">(
    initialModeQuery === "manual" ? "B" : "A"
  );
  const [sliderView, setSliderView] = useState<"orig_a" | "orig_b" | "a_vs_b">("orig_a");
  const [slotConfigs, setSlotConfigs] = useState<{ A: LookSlotConfig; B: LookSlotConfig }>({
    A: { hairstyleId: initialStyleId, beardId: "clean_shaven", toneHex: "", customNotes: "" },
    B: { hairstyleId: lookBQuery, beardId: "clean_shaven", toneHex: "", customNotes: "" },
  });
  const [slotResults, setSlotResults] = useState<{ A: LookSlotResult | null; B: LookSlotResult | null }>({
    A: null,
    B: null,
  });
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultMeta, setResultMeta] = useState<GeneratedResultMeta | null>(null);

  const [sessionData, setSessionData] = useState<SessionDetailsPayload | null>(null);
  const [styles, setStyles] = useState<CatalogueStyleItem[]>([]);
  const [capabilities, setCapabilities] = useState<TryOnCapabilitiesPayload | null>(null);
  const [activeCelebrity, setActiveCelebrity] = useState<CelebrityTryOnRef | null>(null);

  const [selectedHairstyleId, setSelectedHairstyleId] = useState(initialStyleId);
  const [selectedBeardId, setSelectedBeardId] = useState(initialBeardIdQuery || "clean_shaven");
  const [selectedMustache, setSelectedMustache] = useState<string>("Natural Chevron");
  const [customNotes, setCustomNotes] = useState("");
  const [showPrompt, setShowPrompt] = useState(false);

  const [selectedColor, setSelectedColor] = useState(HAIR_COLOR_PRESETS[2].hex);
  const [studioTintHex, setStudioTintHex] = useState("");
  const [intensity, setIntensity] = useState(0.55);

  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [generationStep, setGenerationStep] = useState(0);
  const [statusLabel, setStatusLabel] = useState("");
  const [savingConsent, setSavingConsent] = useState(false);
  const [savingLookbook, setSavingLookbook] = useState(false);
  const [lookbookSavedId, setLookbookSavedId] = useState<string | null>(null);
  const [activeBarberCard, setActiveBarberCard] = useState<BarberCardStyle | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const maskCacheRef = useRef<CachedHairMask | null>(null);

  useEffect(() => {
    let active = true;
    async function loadWorkspace() {
      try {
        const [sessionRes, catRes, capRes, celebRes] = await Promise.all([
          fetch(`/api/analysis/${encodeURIComponent(analysisId)}`),
          fetch("/api/catalogue"),
          fetch(`/api/tryon/capabilities?sessionId=${encodeURIComponent(analysisId)}`),
          initialCelebritySlug
            ? fetch(`/api/celebrities?slug=${encodeURIComponent(initialCelebritySlug)}`)
            : Promise.resolve(null),
        ]);

        const sessionJson = await sessionRes.json();
        if (!sessionRes.ok) throw new Error(sessionJson.error || "Could not load session.");

        const catJson = catRes.ok ? await catRes.json() : { styles: [] };
        const capJson = capRes.ok ? await capRes.json() : null;
        const celebJson = celebRes && celebRes.ok ? await celebRes.json() : null;

        if (!active) return;

        const loadedStyles: CatalogueStyleItem[] = Array.isArray(catJson.styles)
          ? catJson.styles
          : [];
        setSessionData(sessionJson);
        setSourceUrl(sessionJson.session?.sourceImageUrl ?? null);
        setStyles(loadedStyles);
        if (capJson) setCapabilities(capJson);
        if (celebJson?.celebrities?.[0]) {
          setActiveCelebrity(celebJson.celebrities[0]);
        }

        const hairOptions = loadedStyles.filter((s) => s.category !== "beard");
        const beardOptions = loadedStyles.filter((s) => s.category === "beard");

        const hairRecIds = extractRecIds(sessionJson.recommendations, "hairstyle");
        const beardRecIds = extractRecIds(sessionJson.recommendations, "beard");

        const defaultHairA =
          (lookAQuery && hairOptions.some((s) => s._id === lookAQuery) && lookAQuery) ||
          (initialStyleId && hairOptions.some((s) => s._id === initialStyleId) && initialStyleId) ||
          (hairRecIds[0] && hairOptions.some((s) => s._id === hairRecIds[0]) && hairRecIds[0]) ||
          hairOptions[0]?._id ||
          "";

        const defaultHairB =
          (lookBQuery && hairOptions.some((s) => s._id === lookBQuery) && lookBQuery) ||
          (hairRecIds[1] && hairOptions.some((s) => s._id === hairRecIds[1]) && hairRecIds[1]) ||
          hairOptions[1]?._id ||
          defaultHairA;

        const defaultBeardA =
          (initialBeardIdQuery &&
            beardOptions.some((s) => s._id === initialBeardIdQuery) &&
            initialBeardIdQuery) ||
          (initialStyleId && beardOptions.some((s) => s._id === initialStyleId) && initialStyleId) ||
          (beardRecIds[0] && beardOptions.some((s) => s._id === beardRecIds[0]) && beardRecIds[0]) ||
          "clean_shaven";
        const defaultBeardB =
          (beardRecIds[1] && beardOptions.some((s) => s._id === beardRecIds[1]) && beardRecIds[1]) ||
          defaultBeardA;

        const chosenBeardDoc = beardOptions.find((s) => s._id === defaultBeardA);
        setSelectedHairstyleId(initialModeQuery === "manual" ? defaultHairB : defaultHairA);
        setSelectedBeardId(initialModeQuery === "manual" ? defaultBeardB : defaultBeardA);
        setSelectedMustache(getRecommendedMustacheForBeard(chosenBeardDoc?.name));
        setSlotConfigs({
          A: { hairstyleId: defaultHairA, beardId: defaultBeardA, toneHex: "", customNotes: "" },
          B: { hairstyleId: defaultHairB, beardId: defaultBeardB, toneHex: "", customNotes: "" },
        });
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load try-on studio.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadWorkspace();
    return () => {
      active = false;
    };
  }, [analysisId, initialStyleId, initialBeardIdQuery, initialModeQuery, initialCelebritySlug, lookAQuery, lookBQuery]);

  // Animate the 4-step generation stepper while processing is active
  useEffect(() => {
    if (!processing) {
      setGenerationStep(0);
      return;
    }
    setGenerationStep(1);
    const t1 = setTimeout(() => setGenerationStep(2), 700);
    const t2 = setTimeout(() => setGenerationStep(3), 1500);
    const t3 = setTimeout(() => setGenerationStep(4), 2300);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [processing]);

  function extractRecIds(
    recs: SessionDetailsPayload["recommendations"],
    targetType: "hairstyle" | "beard"
  ): string[] {
    if (!Array.isArray(recs)) return [];
    const block = recs.find(
      (r) => r.type === targetType || r.recommendationType === targetType
    );
    if (!block?.items) return [];
    return block.items
      .slice()
      .sort((a, b) => a.rank - b.rank)
      .map((item) =>
        typeof item.styleId === "string" ? item.styleId : item.styleId?._id || ""
      )
      .filter(Boolean);
  }

  const recommendedHairIds = useMemo(
    () => extractRecIds(sessionData?.recommendations, "hairstyle"),
    [sessionData?.recommendations]
  );
  const recommendedBeardIds = useMemo(
    () => extractRecIds(sessionData?.recommendations, "beard"),
    [sessionData?.recommendations]
  );

  const hairstyleList = useMemo(
    () => styles.filter((s) => s.category !== "beard"),
    [styles]
  );
  const beardList = useMemo(
    () => styles.filter((s) => s.category === "beard"),
    [styles]
  );

  const selectedHairstyle = useMemo(
    () => hairstyleList.find((s) => s._id === selectedHairstyleId) || hairstyleList[0] || null,
    [hairstyleList, selectedHairstyleId]
  );
  const selectedBeard = useMemo(
    () =>
      selectedBeardId !== "clean_shaven"
        ? beardList.find((s) => s._id === selectedBeardId) || null
        : null,
    [beardList, selectedBeardId]
  );

  const selectedBeardName = selectedBeard ? selectedBeard.name : "Clean-Shaven";

  const filteredHairstyleList = useMemo(() => {
    const q = styleSearch.trim().toLowerCase();
    return hairstyleList.filter((s) => {
      if (styleCategoryFilter !== "all" && s.category !== styleCategoryFilter) return false;
      if (q && !s.name.toLowerCase().includes(q) && !s.description.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [hairstyleList, styleSearch, styleCategoryFilter]);

  const liveManualFit = useMemo(() => {
    if (!selectedHairstyle) return null;
    const hairTraits =
      sessionData?.hairAnalysis?.userConfirmed || sessionData?.hairAnalysis?.aiEstimates;
    return evaluateManualComboFit({
      hairstyle: selectedHairstyle,
      beardName: selectedBeardName,
      mustacheStyle: selectedMustache,
      faceShape: sessionData?.session?.confirmedFaceShape,
      hairTexture: hairTraits?.hairTexture,
      hairDensity: hairTraits?.hairDensity,
    });
  }, [
    selectedHairstyle,
    selectedBeardName,
    selectedMustache,
    sessionData?.session?.confirmedFaceShape,
    sessionData?.hairAnalysis?.userConfirmed,
    sessionData?.hairAnalysis?.aiEstimates,
  ]);

  function switchSelectionMode(nextMode: "auto" | "manual") {
    setSelectionMode(nextMode);
    setActiveCelebrity(null);
    if (nextMode === "auto") {
      switchActiveSlot("A");
      const topHair = recommendedHairIds[0] || hairstyleList[0]?._id || "";
      const topBeard = recommendedBeardIds[0] || "clean_shaven";
      const topBeardDoc = beardList.find((b) => b._id === topBeard);
      if (topHair) setSelectedHairstyleId(topHair);
      setSelectedBeardId(topBeard);
      setSelectedMustache(getRecommendedMustacheForBeard(topBeardDoc?.name));
      setStudioTintHex("");
    } else {
      setCompareMode(true);
      switchActiveSlot("B");
    }
  }

  async function selectSlotAsFinalLook(slotKey: "A" | "B") {
    const slotItem = slotResults[slotKey];
    if (!slotItem) return;
    setSavingLookbook(true);
    setError("");
    try {
      const compactPreview = slotItem.url.startsWith("data:image/")
        ? await compressUrlToLookbookJpeg(slotItem.url)
        : slotItem.url.startsWith("/api/images/")
        ? undefined
        : await compressUrlToLookbookJpeg(slotItem.url);

      const res = await fetch("/api/tryon/lookbook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          analysisId,
          hairstyleId: slotItem.meta.hairstyleId,
          beardId: slotItem.meta.beardId ?? "clean_shaven",
          mustacheStyle: slotItem.meta.mustacheStyle ?? selectedMustache,
          selectionMode: slotKey === "A" ? "auto" : "manual",
          tryOnJobId: slotItem.meta.tryOnJobId,
          provider: slotItem.meta.provider,
          modelUsed: slotItem.meta.modelUsed,
          prompt: slotItem.meta.prompt,
          renderedImageBase64: compactPreview,
        }),
      });
      const json = await res.json();
      if (res.ok && json.id) {
        setLookbookSavedId(json.id);
      }
      openSlotBarberCard({
        hairstyleName: slotItem.meta.hairstyleName,
        category: "men_hair",
        referenceImageUrl: slotItem.referenceImageUrl,
        maintenanceLevel: slotItem.maintenanceLevel,
        hairstyleId: slotItem.meta.hairstyleId,
        beardStyleId: slotItem.meta.beardId,
        beardName: slotItem.meta.beardName,
        mustacheStyle: slotItem.meta.mustacheStyle ?? selectedMustache,
        toneName: slotItem.meta.toneName,
        tryOnJobId: json?.id ?? slotItem.meta.tryOnJobId,
        previewUrl: slotItem.url,
        barberSpec: slotItem.barberSpec,
      });
      setNotice(
        `Selected ${slotKey === "A" ? "Auto AI Best (Look A)" : "My Manual Pick (Look B)"} as your Final Look and opened your tailored Barber Blueprint Card.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not finalize selected look.");
    } finally {
      setSavingLookbook(false);
    }
  }

  const generationSteps = useMemo(
    () => [
      "Analyzing facial geometry and skin tone",
      `Sculpting hair architecture (${selectedHairstyle?.name || "selected style"})`,
      `Blending facial hair and sideburns (${selectedBeardName})`,
      "Harmonizing natural lighting and textures",
    ],
    [selectedHairstyle?.name, selectedBeardName]
  );

  const activeToneName =
    HAIR_COLOR_PRESETS.find((p) => p.hex === studioTintHex)?.name || "Natural Tone Preserve";

  function buildLookEffectSummary(styleItem: CatalogueStyleItem, beardTitle: string): string {
    const shape = sessionData?.session?.confirmedFaceShape || "balanced";
    return `If you choose ${styleItem.name}${
      beardTitle !== "Clean-Shaven" ? ` paired with ${beardTitle}` : ""
    }, it creates sharper temple structure and balanced proportions because ${styleItem.barberSpec.topStyle.toLowerCase()} with ${styleItem.barberSpec.fadeType.toLowerCase()} complements your ${shape} facial outline.`;
  }

  function switchActiveSlot(nextSlot: "A" | "B") {
    setSlotConfigs((prev) => ({
      ...prev,
      [activeSlot]: {
        hairstyleId: selectedHairstyle?._id || selectedHairstyleId,
        beardId: selectedBeardId,
        toneHex: studioTintHex,
        customNotes,
      },
    }));
    const targetCfg = slotConfigs[nextSlot];
    setActiveSlot(nextSlot);
    if (targetCfg.hairstyleId) setSelectedHairstyleId(targetCfg.hairstyleId);
    setSelectedBeardId(targetCfg.beardId || "clean_shaven");
    setStudioTintHex(targetCfg.toneHex || "");
    setCustomNotes(targetCfg.customNotes || "");
    const existingRes = slotResults[nextSlot];
    if (existingRes) {
      setResultUrl(existingRes.url);
      setResultMeta(existingRes.meta);
    }
    setSliderView(nextSlot === "A" ? "orig_a" : "orig_b");
    setLookbookSavedId(null);
  }

  function buildLocalPromptPreview(): string {
    if (!selectedHairstyle) return "";
    const spec = selectedHairstyle.barberSpec;
    const hairTraits = sessionData?.hairAnalysis?.userConfirmed || sessionData?.hairAnalysis?.aiEstimates;
    const faceShape = sessionData?.session?.confirmedFaceShape;
    return (
      `A crisp, photorealistic portrait of the exact person in the reference photo, wearing a ` +
      `${selectedHairstyle.name} (${spec.topStyle}, ${spec.topLength}, ${spec.sideStyle}, ${spec.fadeType}) ` +
      `${selectedBeard ? `and a ${selectedBeard.name}${selectedBeard.barberSpec.beardDetails ? ` with ${selectedBeard.barberSpec.beardDetails}` : ""}` : "with a clean-shaven jawline"}.` +
      `${faceShape ? ` Tailored for ${faceShape} face shape` : ""}` +
      `${hairTraits?.hairTexture && hairTraits.hairTexture !== "unknown" ? ` and ${hairTraits.hairTexture} hair` : ""}.` +
      `${customNotes.trim() ? ` Notes: ${customNotes.trim()}.` : ""}`
    );
  }

  async function ensureHairMask(url: string): Promise<CachedHairMask> {
    if (maskCacheRef.current?.sourceUrl === url) {
      return maskCacheRef.current;
    }

    setStatusLabel("Initializing on-device MediaPipe hair segmenter...");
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
      throw new Error("Could not isolate hair region for on-device preview.");
    }

    const maskArrCopy = new Float32Array(hairMask.getAsFloat32Array());
    const maskW = hairMask.width;
    const maskH = hairMask.height;
    const basePixels = new Uint8ClampedArray(
      ctx.getImageData(0, 0, canvas.width, canvas.height).data
    );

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

  async function renderOnDeviceHairPreview(targetHex: string, tintStrength: number): Promise<string> {
    if (!sourceUrl || !canvasRef.current) {
      throw new Error("Select a portrait first to render an on-device preview.");
    }
    const cached = await ensureHairMask(sourceUrl);
    setStatusLabel("Harmonizing strand lighting & edges locally...");

    const canvas = canvasRef.current;
    canvas.width = cached.width;
    canvas.height = cached.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable.");

    const outputData = ctx.createImageData(cached.width, cached.height);
    outputData.data.set(cached.basePixels);
    const pixels = outputData.data;

    if (targetHex) {
      const rT = parseInt(targetHex.slice(1, 3), 16);
      const gT = parseInt(targetHex.slice(3, 5), 16);
      const bT = parseInt(targetHex.slice(5, 7), 16);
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

            let edgeWeight = smoothstep(0.52, 0.84, prob);
            const looksWarmSkin = rS > gS + 14 && gS > bS + 10 && rS > 110;
            if (prob < 0.78 && looksWarmSkin) {
              edgeWeight *= 0.25;
            }

            const alpha = edgeWeight * tintStrength;
            if (alpha > 0.01) {
              const srcLum = (0.299 * rS + 0.587 * gS + 0.114 * bS) / 255;
              const liftedLum = srcLum + Math.max(0, targetLum - srcLum) * 0.34 * edgeWeight;
              const factor = Math.max(
                0.32,
                Math.min(1.45, (liftedLum / Math.max(0.18, targetLum)) * 0.95)
              );
              pixels[idx] = Math.round(rS * (1 - alpha) + Math.min(255, rT * factor) * alpha);
              pixels[idx + 1] = Math.round(gS * (1 - alpha) + Math.min(255, gT * factor) * alpha);
              pixels[idx + 2] = Math.round(bS * (1 - alpha) + Math.min(255, bT * factor) * alpha);
            }
          }
        }
      }
    } else {
      // Natural tone clarity pass: gently boosts localized strand contrast inside hair mask only
      for (let y = 0; y < cached.height; y++) {
        const my = Math.min(cached.maskH - 1, Math.floor((y / cached.height) * cached.maskH));
        for (let x = 0; x < cached.width; x++) {
          const mx = Math.min(cached.maskW - 1, Math.floor((x / cached.width) * cached.maskW));
          const prob = cached.maskArr[my * cached.maskW + mx];
          if (prob > 0.56) {
            const idx = (y * cached.width + x) * 4;
            const w = smoothstep(0.56, 0.88, prob) * 0.14;
            pixels[idx] = Math.min(255, Math.max(0, Math.round((pixels[idx] - 128) * (1 + w) + 128)));
            pixels[idx + 1] = Math.min(
              255,
              Math.max(0, Math.round((pixels[idx + 1] - 128) * (1 + w) + 128))
            );
            pixels[idx + 2] = Math.min(
              255,
              Math.max(0, Math.round((pixels[idx + 2] - 128) * (1 + w) + 128))
            );
          }
        }
      }
    }

    ctx.putImageData(outputData, 0, 0);
    return canvas.toDataURL("image/jpeg", 0.9);
  }

  async function runHairColorPreview() {
    if (!sourceUrl || !canvasRef.current) return;
    setProcessing(true);
    setError("");
    setNotice("");
    setLookbookSavedId(null);

    try {
      const hex = selectedColor || HAIR_COLOR_PRESETS[2].hex;
      const dataUrl = await renderOnDeviceHairPreview(hex, intensity);
      setResultUrl(dataUrl);
      setResultMeta({
        hairstyleName: selectedHairstyle?.name || "Custom Hair Colour",
        beardName: selectedBeardName,
        isLiveGenerative: false,
        provider: "mediapipe-mask-recolor",
        modelUsed: "mediapipe-hair-segmenter",
        prompt: buildLocalPromptPreview(),
      });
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

  async function runOnDeviceStylePreview() {
    if (!sourceUrl || !selectedHairstyle) return;
    setProcessing(true);
    setError("");
    setNotice("");
    setLookbookSavedId(null);

    try {
      const dataUrl = await renderOnDeviceHairPreview(studioTintHex, 0.48);
      const effectSummary = buildLookEffectSummary(selectedHairstyle, selectedBeardName);
      const metaObj: GeneratedResultMeta = {
        hairstyleId: selectedHairstyle._id,
        hairstyleName: selectedHairstyle.name,
        beardId: selectedBeard?._id ?? null,
        beardName: selectedBeardName,
        toneName: activeToneName,
        effectSummary,
        isLiveGenerative: false,
        provider: "mediapipe-on-device-composite",
        modelUsed: "mediapipe-hair-segmenter-on-device",
        prompt: buildLocalPromptPreview(),
      };
      setResultUrl(dataUrl);
      setResultMeta(metaObj);
      setSlotResults((prev) => ({
        ...prev,
        [activeSlot]: {
          url: dataUrl,
          meta: metaObj,
          barberSpec: {
            ...selectedHairstyle.barberSpec,
            beardDetails: selectedBeard
              ? `${selectedBeard.name}: ${selectedBeard.barberSpec.beardDetails || selectedBeard.barberSpec.topStyle}`
              : "Clean-Shaven jawline",
          },
          referenceImageUrl: selectedHairstyle.referenceImageUrl,
          maintenanceLevel: selectedHairstyle.maintenanceLevel,
        },
      }));
      if (compareMode) {
        setSliderView(activeSlot === "A" ? "orig_a" : "orig_b");
      }
      setNotice(
        `On-Device MediaPipe colour-tint fallback rendered for ${selectedHairstyle.name} (${activeToneName}). Note: in-browser segmentation applies tone direction locally without full 3D hairstyle/beard synthesis.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "On-device preview failed.");
    } finally {
      setProcessing(false);
      setStatusLabel("");
    }
  }

  async function grantExternalConsentForSession() {
    setSavingConsent(true);
    setError("");
    try {
      const res = await fetch("/api/consent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: analysisId,
          processForAnalysis: true,
          storeImageForHistory: Boolean(capabilities?.hasStorageConsentForSession),
          externalGenerativePreview: true,
          academicEvaluationUse: false,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Unable to update consent.");
      setCapabilities((prev) =>
        prev ? { ...prev, hasExternalConsentForSession: true } : prev
      );
      setNotice("External generative preview opt-in consent saved for this session.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not record consent.");
    } finally {
      setSavingConsent(false);
    }
  }

  async function runGenerativeTryOn() {
    if (!sourceUrl || (!selectedHairstyle && !activeCelebrity)) return;
    setProcessing(true);
    setError("");
    setNotice("");
    setLookbookSavedId(null);

    try {
      setStatusLabel(
        activeCelebrity
          ? `Preparing multi-reference transfer (${activeCelebrity.name}) <= 512px...`
          : "Preparing resized portrait (<= 512px) for secure generation..."
      );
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
      const ictx = imgCanvas.getContext("2d");
      if (!ictx) throw new Error("Canvas context unavailable.");
      ictx.drawImage(img, 0, 0, targetW, targetH);

      const res = await fetch("/api/tryon/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          analysisId,
          hairstyleId: activeCelebrity ? undefined : selectedHairstyle?._id,
          celebritySlug: activeCelebrity ? activeCelebrity.slug : undefined,
          beardId: activeCelebrity ? undefined : selectedBeardId,
          mustacheStyle: activeCelebrity ? undefined : selectedMustache,
          selectionMode,
          lookSlot: compareMode ? activeSlot : selectionMode === "auto" ? "A" : "B",
          targetColorName: activeToneName,
          customNotes: customNotes.trim() || undefined,
          width: targetW,
          height: targetH,
          resizedImageBase64: imgCanvas.toDataURL("image/jpeg", 0.9),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (data.code === "TRYON_DISABLED") {
          setError(
            `${data.error} Click "Preview Style & Tone On-Device" below for instant in-browser visualization.`
          );
          return;
        }
        throw new Error(data.error || "Generative try-on failed.");
      }

      const effectSummary = activeCelebrity
        ? `Multi-reference celebrity transfer from ${activeCelebrity.name} (${activeCelebrity.hairStyleName}${activeCelebrity.beardStyle !== "N/A" ? ` + ${activeCelebrity.beardStyle}` : ""}).`
        : selectedHairstyle
        ? buildLookEffectSummary(selectedHairstyle, data.beardName || selectedBeardName)
        : undefined;
      const metaObj: GeneratedResultMeta = {
        tryOnJobId: data.tryOnId,
        hairstyleId: activeCelebrity ? undefined : selectedHairstyle?._id,
        hairstyleName: data.hairstyleName,
        beardId: activeCelebrity ? null : selectedBeard?._id ?? null,
        beardName: data.beardName,
        mustacheStyle: data.mustacheStyle ?? selectedMustache,
        selectionMode: data.selectionMode ?? selectionMode,
        fitScore: liveManualFit?.score,
        fitBadge: liveManualFit?.badge,
        celebritySlug: data.celebritySlug ?? activeCelebrity?.slug ?? null,
        celebrityName: data.celebrityName ?? activeCelebrity?.name ?? null,
        multiReference: Boolean(data.multiReference),
        toneName: activeToneName,
        effectSummary,
        isLiveGenerative: true,
        provider: data.provider,
        modelUsed: data.modelUsed,
        prompt: data.prompt,
      };
      setResultUrl(data.resultImageUrl);
      setResultMeta(metaObj);
      setSlotResults((prev) => ({
        ...prev,
        [activeSlot]: {
          url: data.resultImageUrl,
          meta: metaObj,
          barberSpec: activeCelebrity
            ? {
                topStyle: activeCelebrity.hairSilhouette,
                topLength: activeCelebrity.hairLengthSize,
                sideStyle: activeCelebrity.barberBlueprint.clipperGuards,
                fadeType: activeCelebrity.barberBlueprint.hairlineNapeDetails,
                backStyle: activeCelebrity.barberBlueprint.hairlineNapeDetails,
                beardDetails:
                  activeCelebrity.beardStyle !== "N/A"
                    ? `${activeCelebrity.beardStyle} · ${activeCelebrity.barberBlueprint.beardMustacheTrim}`
                    : undefined,
                stylingInstructions: activeCelebrity.barberBlueprint.stylingProducts,
              }
            : {
                ...(selectedHairstyle?.barberSpec ?? {
                  topStyle: data.hairstyleName,
                  topLength: "Medium",
                  sideStyle: "Tapered",
                  fadeType: "Natural taper",
                  backStyle: "Tapered neckline",
                  stylingInstructions: "Matte clay",
                }),
                beardDetails: selectedBeard
                  ? `${selectedBeard.name}: ${selectedBeard.barberSpec.beardDetails || selectedBeard.barberSpec.topStyle}`
                  : "Clean-Shaven jawline",
              },
          referenceImageUrl:
            activeCelebrity?.imageUrl ??
            selectedHairstyle?.referenceImageUrl ??
            "/images/placeholders/men-hair-placeholder.svg",
          maintenanceLevel: selectedHairstyle?.maintenanceLevel ?? "medium",
        },
      }));
      if (compareMode) {
        setSliderView(activeSlot === "A" ? "orig_a" : "orig_b");
      }
      if (typeof data.quotaRemaining === "number") {
        setCapabilities((prev) =>
          prev ? { ...prev, remainingToday: data.quotaRemaining } : prev
        );
      }
      setNotice(data.disclaimer || "Generative AI preview completed.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Generative try-on failed.");
    } finally {
      setProcessing(false);
      setStatusLabel("");
    }
  }

  async function handleSaveToLookbook() {
    if (!resultUrl || !resultMeta) return;
    if (!resultMeta.tryOnJobId && !selectedHairstyle) return;
    setSavingLookbook(true);
    setError("");
    try {
      const compactPreview = resultUrl.startsWith("data:image/")
        ? await compressUrlToLookbookJpeg(resultUrl)
        : resultUrl.startsWith("/api/images/")
        ? undefined
        : await compressUrlToLookbookJpeg(resultUrl);

      const res = await fetch("/api/tryon/lookbook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          analysisId,
          hairstyleId: resultMeta.celebritySlug ? undefined : selectedHairstyle?._id,
          beardId: resultMeta.celebritySlug ? undefined : selectedBeardId,
          mustacheStyle: resultMeta.mustacheStyle ?? selectedMustache,
          selectionMode: resultMeta.selectionMode ?? selectionMode,
          tryOnJobId: resultMeta.tryOnJobId,
          provider: resultMeta.provider,
          modelUsed: resultMeta.modelUsed,
          prompt: resultMeta.prompt,
          customNotes: customNotes.trim() || undefined,
          renderedImageBase64: compactPreview,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Unable to save to Lookbook.");
      setLookbookSavedId(json.id);
      setResultMeta((prev) => (prev ? { ...prev, tryOnJobId: json.id } : prev));
      setNotice("Saved to your personal Try-On Lookbook under Saved Styles & Dashboard.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save to Lookbook.");
    } finally {
      setSavingLookbook(false);
    }
  }

  function openLinkedBarberCard() {
    if (activeCelebrity) {
      setActiveBarberCard({
        name: `${activeCelebrity.name} — ${activeCelebrity.hairStyleName}`,
        category: activeCelebrity.genderFocus === "womens" ? "women_hair" : "men_hair",
        referenceImageUrl: activeCelebrity.imageUrl,
        maintenanceLevel: "medium",
        confirmedFaceShape: sessionData?.session?.confirmedFaceShape,
        hairColorTone: activeCelebrity.hairColorTone,
        sessionId: analysisId,
        tryOnJobId: resultMeta?.tryOnJobId ?? null,
        tryOnPreviewUrl: resultUrl && resultUrl.length < 250000 ? resultUrl : null,
        barberSpec: {
          topStyle: activeCelebrity.hairSilhouette,
          topLength: activeCelebrity.hairLengthSize,
          sideStyle: activeCelebrity.barberBlueprint.clipperGuards,
          fadeType: activeCelebrity.barberBlueprint.hairlineNapeDetails,
          backStyle: activeCelebrity.barberBlueprint.hairlineNapeDetails,
          beardDetails:
            activeCelebrity.beardStyle !== "N/A"
              ? `${activeCelebrity.beardStyle} · ${activeCelebrity.barberBlueprint.beardMustacheTrim}`
              : undefined,
          stylingInstructions: activeCelebrity.barberBlueprint.stylingProducts,
        },
        barberBlueprint: {
          clipperGuardProgression: activeCelebrity.barberBlueprint.clipperGuards,
          topScissorTechnique: activeCelebrity.barberBlueprint.topScissorTechnique,
          hairlineAndNape: activeCelebrity.barberBlueprint.hairlineNapeDetails,
          beardAndMustacheTrim: activeCelebrity.barberBlueprint.beardMustacheTrim,
          readThisToBarber: activeCelebrity.barberBlueprint.readThisToBarber,
        },
      });
      return;
    }
    if (!selectedHairstyle) return;
    openSlotBarberCard({
      hairstyleName: selectedHairstyle.name,
      category: selectedHairstyle.category,
      referenceImageUrl: selectedHairstyle.referenceImageUrl,
      maintenanceLevel: selectedHairstyle.maintenanceLevel,
      hairstyleId: selectedHairstyle._id,
      beardStyleId: selectedBeard?._id ?? null,
      beardName: selectedBeardName,
      toneName: activeToneName,
      tryOnJobId: resultMeta?.tryOnJobId ?? null,
      previewUrl: resultUrl,
      barberSpec: {
        ...selectedHairstyle.barberSpec,
        beardDetails: selectedBeard
          ? `${selectedBeard.name}: ${
              selectedBeard.barberSpec.beardDetails || selectedBeard.barberSpec.topStyle
            }`
          : "Clean-Shaven (sharp cheek & neck clean-up)",
      },
    });
  }

  function openSlotBarberCard(opts: {
    hairstyleName: string;
    category: string;
    referenceImageUrl: string;
    maintenanceLevel: string;
    hairstyleId?: string;
    beardStyleId?: string | null;
    beardName: string;
    mustacheStyle?: string;
    toneName?: string;
    tryOnJobId?: string | null;
    previewUrl?: string | null;
    barberSpec: IBarberSpec;
  }) {
    const hairTraits =
      sessionData?.hairAnalysis?.userConfirmed || sessionData?.hairAnalysis?.aiEstimates;
    const traitSummary = hairTraits
      ? [hairTraits.hairTexture, hairTraits.hairLength, hairTraits.hairDensity]
          .filter((v) => v && v !== "unknown")
          .join(" · ")
      : undefined;

    const blueprint = buildBarberExecutionBlueprint(
      { name: opts.hairstyleName, category: opts.category, barberSpec: opts.barberSpec },
      {
        beardName: opts.beardName,
        beardDetails: opts.barberSpec.beardDetails,
        mustacheStyle: opts.mustacheStyle ?? selectedMustache,
        faceShape: sessionData?.session?.confirmedFaceShape,
        customNotes,
      }
    );

    setActiveBarberCard({
      name: opts.hairstyleName,
      category: opts.category,
      referenceImageUrl: opts.referenceImageUrl,
      maintenanceLevel: opts.maintenanceLevel,
      confirmedFaceShape: sessionData?.session?.confirmedFaceShape,
      hairCharacteristics: traitSummary,
      hairColorTone: opts.toneName,
      beardStyleName: opts.beardName,
      mustacheStyleName: opts.mustacheStyle ?? selectedMustache,
      barberBlueprint: blueprint,
      sessionId: analysisId,
      hairstyleId: opts.hairstyleId,
      beardStyleId: opts.beardStyleId,
      tryOnJobId: opts.tryOnJobId ?? null,
      tryOnPreviewUrl: opts.previewUrl && opts.previewUrl.length < 250000 ? opts.previewUrl : null,
      barberSpec: opts.barberSpec,
    });
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="h-16 animate-pulse rounded-2xl border border-[#E7E3DA] bg-white/80" />
        <div className="grid gap-6 md:grid-cols-12">
          <div className="aspect-[3/4] max-h-[560px] animate-pulse rounded-3xl border border-[#E7E3DA] bg-white/80 md:col-span-7" />
          <div className="h-[460px] animate-pulse rounded-3xl border border-[#E7E3DA] bg-white/80 md:col-span-5" />
        </div>
      </div>
    );
  }

  const effectiveBeforeUrl =
    compareMode && sliderView === "a_vs_b" && slotResults.A
      ? slotResults.A.url
      : sourceUrl;
  const effectiveAfterUrl =
    compareMode && sliderView === "orig_b" && slotResults.B
      ? slotResults.B.url
      : compareMode && sliderView === "a_vs_b" && slotResults.B
      ? slotResults.B.url
      : compareMode && sliderView === "orig_a" && slotResults.A
      ? slotResults.A.url
      : resultUrl;

  const effectiveBeforeLabel =
    compareMode && sliderView === "a_vs_b" && slotResults.A
      ? `Look A: ${slotResults.A.meta.hairstyleName}`
      : "Original";

  const effectiveAfterMeta =
    compareMode && (sliderView === "orig_b" || sliderView === "a_vs_b") && slotResults.B
      ? slotResults.B.meta
      : compareMode && sliderView === "orig_a" && slotResults.A
      ? slotResults.A.meta
      : resultMeta;

  const sliderAfterLabel = effectiveAfterMeta
    ? effectiveAfterMeta.isLiveGenerative
      ? `${compareMode ? (sliderView === "orig_a" ? "Look A · " : "Look B · ") : ""}FLUX.2: ${effectiveAfterMeta.hairstyleName}`
      : `Colour Tint Only: ${effectiveAfterMeta.hairstyleName}`
    : "Preview";

  return (
    <div className="mx-auto max-w-5xl space-y-6">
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
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <h1 className="font-display text-3xl font-semibold text-[#20211F]">
              Virtual Try-On Studio
            </h1>
            {sessionData?.session?.confirmedFaceShape && (
              <span className="rounded-full border border-[#E7E3DA] bg-white px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#737A66]">
                {sessionData.session.confirmedFaceShape} Face
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-[#5F5E57]">
            Confirm your target hairstyle and beard pairing, inspect the Before/After slider, and save to your Lookbook or Barber Card.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex gap-1 rounded-full border border-[#E7E3DA] bg-white p-1">
            {(
              [
                { id: "studio", label: "Style & Beard Studio" },
                { id: "hair_color", label: "Hair Colour Tint" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setError("");
                }}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                  tab === item.id
                    ? "bg-[#242521] text-[#F7F5F0]"
                    : "text-[#5F5E57] hover:bg-[#F7F5F0] hover:text-[#20211F]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          {tab === "studio" && (
            <>
              <button
                type="button"
                onClick={() => setLiveMirrorOpen((v) => !v)}
                aria-pressed={liveMirrorOpen}
                data-testid="toggle-live-mirror"
                className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors ${
                  liveMirrorOpen
                    ? "border-[#B69A70] bg-[#1E1F1C] text-[#E5CFA9]"
                    : "border-[#E7E3DA] bg-white text-[#5F5E57] hover:border-[#B69A70] hover:text-[#20211F]"
                }`}
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                {liveMirrorOpen ? "Live Mirror Active" : "Live On-Face Mirror"}
              </button>
              <button
                type="button"
                onClick={() => setCompareMode((v) => !v)}
                aria-pressed={compareMode}
                className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors ${
                  compareMode
                    ? "border-[#B69A70] bg-[#B69A70]/20 text-[#20211F]"
                    : "border-[#E7E3DA] bg-white text-[#5F5E57] hover:border-[#B69A70] hover:text-[#20211F]"
                }`}
              >
                {compareMode ? "Auto vs. Manual Active" : "Compare Auto vs. Manual"}
              </button>
            </>
          )}
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-12">
        {/* Left Viewport: Portrait / Skeleton Stepper / Live Mirror / Before-After Slider */}
        <div className="space-y-4 md:col-span-7">
          {liveMirrorOpen && !processing && (
            <LiveOnFaceMirror
              sourceUrl={sourceUrl}
              hairstyleName={selectedHairstyle?.name || "Selected Style"}
              beardName={selectedBeardName}
              mustacheStyle={selectedMustache}
              tintHex={studioTintHex}
              fitBadge={liveManualFit?.badge}
            />
          )}
          {processing ? (
            <div
              aria-busy="true"
              className="flex aspect-[3/4] max-h-[620px] w-full flex-col justify-between rounded-3xl border border-[#E7E3DA] bg-[#1A1B18] p-6 text-[#F7F5F0] shadow-xs"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-[#B69A70]">
                  <Sparkles className="h-3.5 w-3.5 animate-pulse" aria-hidden="true" />
                  Rendering Visualization
                </span>
                <span className="text-xs text-[#F7F5F0]/70">
                  Step {Math.max(1, generationStep)} of 4
                </span>
              </div>

              <div className="my-auto flex flex-col items-center gap-4 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#B69A70]/40 bg-white/5">
                  <Loader2 className="h-8 w-8 animate-spin text-[#B69A70]" aria-hidden="true" />
                </div>
                <p className="font-display text-lg font-medium text-[#F7F5F0]">
                  {statusLabel || generationSteps[Math.max(0, generationStep - 1)]}
                </p>
              </div>

              <ol className="space-y-2 rounded-2xl border border-white/10 bg-white/5 p-4 text-xs">
                {generationSteps.map((stepText, idx) => {
                  const stepNum = idx + 1;
                  const done = generationStep > stepNum;
                  const active = generationStep === stepNum;
                  return (
                    <li
                      key={stepText}
                      className={`flex items-center gap-2.5 ${
                        done
                          ? "text-[#A3B18A]"
                          : active
                          ? "font-semibold text-white"
                          : "text-white/45"
                      }`}
                    >
                      {done ? (
                        <Check className="h-3.5 w-3.5 shrink-0 text-[#A3B18A]" aria-hidden="true" />
                      ) : active ? (
                        <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#B69A70]" aria-hidden="true" />
                      ) : (
                        <span className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/25" />
                      )}
                      <span>{stepText}</span>
                    </li>
                  );
                })}
              </ol>
            </div>
          ) : effectiveBeforeUrl && effectiveAfterUrl ? (
            <div className="space-y-3">
              {compareMode && (slotResults.A || slotResults.B) && (
                <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-[#E7E3DA] bg-white p-2 text-xs">
                  <button
                    type="button"
                    disabled={!slotResults.A}
                    onClick={() => setSliderView("orig_a")}
                    className={`rounded-full px-3 py-1.5 font-semibold transition-colors disabled:opacity-45 ${
                      sliderView === "orig_a"
                        ? "bg-[#242521] text-[#F7F5F0]"
                        : "text-[#5F5E57] hover:bg-[#F7F5F0]"
                    }`}
                  >
                    Original vs Look A
                  </button>
                  <button
                    type="button"
                    disabled={!slotResults.B}
                    onClick={() => setSliderView("orig_b")}
                    className={`rounded-full px-3 py-1.5 font-semibold transition-colors disabled:opacity-45 ${
                      sliderView === "orig_b"
                        ? "bg-[#242521] text-[#F7F5F0]"
                        : "text-[#5F5E57] hover:bg-[#F7F5F0]"
                    }`}
                  >
                    Original vs Look B
                  </button>
                  <button
                    type="button"
                    disabled={!slotResults.A || !slotResults.B}
                    onClick={() => setSliderView("a_vs_b")}
                    className={`rounded-full px-3 py-1.5 font-semibold transition-colors disabled:opacity-45 ${
                      sliderView === "a_vs_b"
                        ? "bg-[#B69A70] text-[#20211F]"
                        : "text-[#5F5E57] hover:bg-[#F7F5F0]"
                    }`}
                  >
                    Look A vs Look B
                  </button>
                </div>
              )}

              <BeforeAfterSlider
                beforeUrl={effectiveBeforeUrl}
                afterUrl={effectiveAfterUrl}
                beforeLabel={effectiveBeforeLabel}
                afterLabel={sliderAfterLabel}
              />

              {compareMode && (slotResults.A || slotResults.B) && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {(["A", "B"] as const).map((slotKey) => {
                    const slotItem = slotResults[slotKey];
                    return (
                      <div
                        key={slotKey}
                        className={`rounded-2xl border p-3.5 text-xs ${
                          activeSlot === slotKey
                            ? "border-[#B69A70] bg-white shadow-xs"
                            : "border-[#E7E3DA] bg-[#FCFBF8]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#20211F]">
                            {slotKey === "A" ? "Look A · Auto AI Best" : "Look B · My Manual Pick"}
                          </span>
                          {slotItem ? (
                            <span className="rounded-full bg-[#242521] px-2 py-0.5 text-[10px] font-semibold text-[#B69A70]">
                              {slotItem.meta.fitScore ? `${slotItem.meta.fitScore}% Fit · ` : ""}
                              {slotItem.meta.isLiveGenerative ? "FLUX.2 AI" : "On-Device"}
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => switchSelectionMode(slotKey === "A" ? "auto" : "manual")}
                              className="text-[11px] font-semibold text-[#737A66] underline underline-offset-2"
                            >
                              Configure {slotKey === "A" ? "Auto AI" : "Manual"} →
                            </button>
                          )}
                        </div>
                        {slotItem ? (
                          <div className="mt-2 space-y-2">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={slotItem.url}
                              alt={`Look ${slotKey}: ${slotItem.meta.hairstyleName}`}
                              className="mx-auto aspect-[3/4] max-h-56 w-auto rounded-xl bg-[#F7F5F0] object-cover object-top"
                            />
                            <p className="font-semibold text-[#20211F]">
                              {slotItem.meta.hairstyleName} · {slotItem.meta.beardName}
                              {slotItem.meta.mustacheStyle &&
                              slotItem.meta.mustacheStyle !== "Clean-Shaven"
                                ? ` · ${slotItem.meta.mustacheStyle}`
                                : ""}
                            </p>
                            {slotItem.meta.toneName && (
                              <p className="text-[10px] font-medium text-[#5F5E57]">
                                Tone: {slotItem.meta.toneName}
                              </p>
                            )}
                            {slotItem.meta.effectSummary && (
                              <p className="text-[11px] leading-relaxed text-[#5F5E57]">
                                {slotItem.meta.effectSummary}
                              </p>
                            )}
                            <button
                              type="button"
                              disabled={savingLookbook}
                              onClick={() => selectSlotAsFinalLook(slotKey)}
                              data-testid={`select-final-look-${slotKey}`}
                              className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#242521] px-3 py-2 text-[11px] font-semibold text-[#F7F5F0] transition hover:bg-[#2F312B]"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 text-[#B69A70]" aria-hidden="true" />
                              Select This as My Final Look
                            </button>
                          </div>
                        ) : (
                          <p className="mt-2 text-[11px] text-[#5F5E57]">
                            Not generated yet — switch to Look {slotKey} on the right to preview.
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Post-generation action toolbar */}
              <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#E7E3DA] bg-white p-3">
                <a
                  href={effectiveAfterUrl}
                  download={`stylesense-preview-${analysisId}.jpg`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E3DA] bg-[#FCFBF8] px-4 py-2 text-xs font-semibold text-[#20211F] hover:border-[#B69A70]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Download Preview
                </a>
                <button
                  type="button"
                  disabled={savingLookbook || Boolean(lookbookSavedId)}
                  onClick={handleSaveToLookbook}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#B69A70] bg-[#B69A70]/15 px-4 py-2 text-xs font-semibold text-[#20211F] hover:bg-[#B69A70]/25 disabled:opacity-65"
                >
                  {savingLookbook ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : lookbookSavedId ? (
                    <Check className="h-3.5 w-3.5 text-[#737A66]" aria-hidden="true" />
                  ) : (
                    <BookmarkPlus className="h-3.5 w-3.5 text-[#737A66]" aria-hidden="true" />
                  )}
                  {lookbookSavedId ? "Saved to Lookbook" : "Save to Lookbook"}
                </button>
                <button
                  type="button"
                  onClick={openLinkedBarberCard}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#242521] px-4 py-2 text-xs font-semibold text-[#F7F5F0] hover:bg-[#2F312B]"
                >
                  <ClipboardList className="h-3.5 w-3.5 text-[#B69A70]" aria-hidden="true" />
                  Print Barber Card
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setResultUrl(null);
                    setResultMeta(null);
                    setLookbookSavedId(null);
                    setNotice("");
                  }}
                  aria-label="Reset comparison"
                  className="ml-auto inline-flex items-center gap-1 rounded-full border border-[#E7E3DA] px-3 py-2 text-xs font-semibold text-[#5F5E57] hover:bg-[#F7F5F0] hover:text-[#20211F]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Reset
                </button>
              </div>

              {resultMeta && (
                <div className="rounded-2xl border border-[#E7E3DA] bg-white px-4 py-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-[#20211F]">
                      Model: <span className="font-mono text-[11px] text-[#737A66]">{resultMeta.modelUsed}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowPrompt((v) => !v)}
                      className="text-[11px] font-semibold text-[#737A66] underline-offset-4 hover:underline"
                    >
                      {showPrompt ? "Hide Specifications Prompt" : "View Specifications Prompt"}
                    </button>
                  </div>
                  {showPrompt && (
                    <p className="mt-2 rounded-xl bg-[#F7F5F0] p-2.5 text-[11px] leading-relaxed text-[#5F5E57]">
                      {resultMeta.prompt}
                    </p>
                  )}
                </div>
              )}
            </div>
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
                Your portrait was analyzed without cloud image storage. Select a local portrait photo below to test hairstyles, beard pairings, and hair tones directly in your browser.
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
                      setResultMeta(null);
                      setLookbookSavedId(null);
                      setError("");
                    }
                  }}
                />
              </label>
            </div>
          )}
          <canvas ref={canvasRef} className="hidden" />
        </div>

        {/* Right Column: Interactive Selector & Controls */}
        <div className="space-y-4 md:col-span-5">
          <div className="space-y-4 rounded-3xl border border-[#E7E3DA] bg-white p-6 shadow-xs">
            {tab === "studio" ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Wand2 className="h-4 w-4 text-[#737A66]" aria-hidden="true" />
                    <h2 className="font-display text-lg font-semibold text-[#20211F]">
                      {activeCelebrity ? "Celebrity Reference Transfer" : "Confirm Your Desired Look"}
                    </h2>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                      capabilities?.providerConfigured
                        ? "bg-[#737A66]/15 text-[#20211F]"
                        : "bg-[#B69A70]/20 text-[#20211F]"
                    }`}
                  >
                    {capabilities?.providerConfigured
                      ? activeCelebrity
                        ? "Multi-Ref FLUX.2"
                        : "FLUX.2 AI Primary"
                      : "Colour Tint Fallback"}
                  </span>
                </div>

                {activeCelebrity && (
                  <div className="space-y-3 rounded-2xl border border-[#B69A70]/60 bg-[#1E1F1C] p-4 text-[#F7F5F0]">
                    <div className="flex items-start gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={activeCelebrity.imageUrl}
                        alt={activeCelebrity.name}
                        className="h-16 w-16 shrink-0 rounded-xl border border-[#44463E] object-cover object-top"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#B69A70]/20 px-2 py-0.5 text-[10px] font-semibold text-[#E5CFA9]">
                            <Star className="h-3 w-3" aria-hidden="true" />
                            Reference Image 2 (FLUX.2)
                          </span>
                          <button
                            type="button"
                            onClick={() => setActiveCelebrity(null)}
                            aria-label="Exit celebrity reference mode"
                            className="rounded-full p-1 text-[#C9C5BC] hover:bg-white/10 hover:text-white"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                        <p className="mt-1 truncate font-display text-base font-semibold text-white">
                          {activeCelebrity.name}
                        </p>
                        <p className="truncate text-xs text-[#C9C5BC]">
                          {activeCelebrity.hairStyleName}
                          {activeCelebrity.beardStyle !== "N/A"
                            ? ` · ${activeCelebrity.beardStyle}`
                            : ""}
                        </p>
                      </div>
                    </div>
                    <p className="text-[11px] leading-relaxed text-[#C9C5BC]">
                      Sends your portrait (<code className="text-[#E5CFA9]">input_image_0</code>) +{" "}
                      {activeCelebrity.name}&apos;s portrait (
                      <code className="text-[#E5CFA9]">input_image_1</code>) to transfer only hair
                      &amp; facial hair while keeping your exact face identity.
                    </p>
                    <p className="text-[10px] text-[#A9A69D]">
                      Photo: {activeCelebrity.imageAttribution.author} ·{" "}
                      {activeCelebrity.imageAttribution.license}
                    </p>
                  </div>
                )}

                {/* Dual-Mode Switcher: Automatic AI vs Manual Custom */}
                {!activeCelebrity && (
                  <div className="space-y-2">
                    <div
                      role="tablist"
                      aria-label="Try-on selection mode"
                      className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[#E7E3DA] bg-[#FCFBF8] p-1.5"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={selectionMode === "auto"}
                        data-testid="mode-auto-btn"
                        onClick={() => switchSelectionMode("auto")}
                        className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-colors ${
                          selectionMode === "auto"
                            ? "bg-[#242521] text-[#F7F5F0]"
                            : "text-[#5F5E57] hover:bg-white hover:text-[#20211F]"
                        }`}
                      >
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        Auto AI (Look A){slotResults.A ? " ✓" : ""}
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={selectionMode === "manual"}
                        data-testid="mode-manual-btn"
                        onClick={() => switchSelectionMode("manual")}
                        className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-colors ${
                          selectionMode === "manual"
                            ? "bg-[#242521] text-[#F7F5F0]"
                            : "text-[#5F5E57] hover:bg-white hover:text-[#20211F]"
                        }`}
                      >
                        <Sliders className="h-3.5 w-3.5" aria-hidden="true" />
                        Manual Mix (Look B){slotResults.B ? " ✓" : ""}
                      </button>
                    </div>

                    {/* Real-time Manual Fit Score & Advisory Badge */}
                    {liveManualFit && (
                      <div
                        data-testid="manual-fit-advisory"
                        className="rounded-2xl border border-[#B69A70]/45 bg-[#FCFBF8] px-3.5 py-2.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#20211F]">
                            {liveManualFit.badge}
                          </span>
                          <span className="rounded-full bg-[#B69A70]/20 px-2 py-0.5 text-[10px] font-semibold text-[#6C5839] dark:text-[#E5CFA9]">
                            {selectionMode === "auto" ? "#1 AI Predicted" : "Live Fit Score"}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed text-[#5F5E57]">
                          {liveManualFit.tip}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Hairstyle Selector */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="tryon-hairstyle-select"
                    className="block text-xs font-semibold text-[#20211F]"
                  >
                    1. Target Hairstyle
                  </label>
                  {selectionMode === "manual" && (
                    <div className="flex gap-1.5">
                      <div className="relative flex-1">
                        <Search
                          className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5F5E57]"
                          aria-hidden="true"
                        />
                        <input
                          type="search"
                          value={styleSearch}
                          onChange={(e) => setStyleSearch(e.target.value)}
                          placeholder="Search all styles..."
                          aria-label="Search hairstyles"
                          className="w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] py-1.5 pl-8 pr-2.5 text-xs text-[#20211F]"
                        />
                      </div>
                      <select
                        aria-label="Filter hairstyle category"
                        value={styleCategoryFilter}
                        onChange={(e) =>
                          setStyleCategoryFilter(e.target.value as "all" | "men_hair" | "women_hair")
                        }
                        className="rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-2 py-1.5 text-xs text-[#20211F]"
                      >
                        <option value="all">All</option>
                        <option value="men_hair">Men&apos;s</option>
                        <option value="women_hair">Women&apos;s</option>
                      </select>
                    </div>
                  )}
                  <select
                    id="tryon-hairstyle-select"
                    value={selectedHairstyle?._id || ""}
                    onChange={(e) => {
                      setSelectedHairstyleId(e.target.value);
                      setSelectionMode("manual");
                      setLookbookSavedId(null);
                    }}
                    className="w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2.5 text-xs font-medium text-[#20211F] focus:border-[#737A66] focus:outline-none"
                  >
                    {recommendedHairIds.length > 0 && (
                      <optgroup label="Recommended for Your Profile">
                        {filteredHairstyleList
                          .filter((s) => recommendedHairIds.includes(s._id))
                          .map((s) => (
                            <option key={s._id} value={s._id}>
                              ★ {s.name} ({s.maintenanceLevel} maint.)
                            </option>
                          ))}
                      </optgroup>
                    )}
                    <optgroup label="All Catalogue Hairstyles">
                      {filteredHairstyleList
                        .filter((s) => !recommendedHairIds.includes(s._id))
                        .map((s) => (
                          <option key={s._id} value={s._id}>
                            {s.name} ({s.category.replace("_", " ")})
                          </option>
                        ))}
                    </optgroup>
                  </select>

                  {recommendedHairIds.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {hairstyleList
                        .filter((s) => recommendedHairIds.includes(s._id))
                        .slice(0, 3)
                        .map((s) => (
                          <button
                            key={s._id}
                            type="button"
                            onClick={() => {
                              setSelectedHairstyleId(s._id);
                              setLookbookSavedId(null);
                            }}
                            className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                              selectedHairstyle?._id === s._id
                                ? "bg-[#242521] text-[#F7F5F0]"
                                : "border border-[#E7E3DA] bg-[#FCFBF8] text-[#5F5E57] hover:border-[#B69A70]"
                            }`}
                          >
                            {s.name}
                          </button>
                        ))}
                    </div>
                  )}
                </div>

                {/* Beard & Dedicated Mustache Selectors */}
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="tryon-beard-select"
                      className="block text-xs font-semibold text-[#20211F]"
                    >
                      2. Beard Style
                    </label>
                    <select
                      id="tryon-beard-select"
                      value={selectedBeardId}
                      onChange={(e) => {
                        setSelectedBeardId(e.target.value);
                        setLookbookSavedId(null);
                      }}
                      className="w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2.5 text-xs font-medium text-[#20211F] focus:border-[#737A66] focus:outline-none"
                    >
                      <option value="clean_shaven">Clean-Shaven</option>
                      {recommendedBeardIds.length > 0 && (
                        <optgroup label="Recommended">
                          {beardList
                            .filter((s) => recommendedBeardIds.includes(s._id))
                            .map((s) => (
                              <option key={s._id} value={s._id}>
                                ★ {s.name}
                              </option>
                            ))}
                        </optgroup>
                      )}
                      <optgroup label="All Beard Styles">
                        {beardList
                          .filter((s) => !recommendedBeardIds.includes(s._id))
                          .map((s) => (
                            <option key={s._id} value={s._id}>
                              {s.name}
                            </option>
                          ))}
                      </optgroup>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="tryon-mustache-select"
                      className="block text-xs font-semibold text-[#20211F]"
                    >
                      3. Mustache Style
                    </label>
                    <select
                      id="tryon-mustache-select"
                      value={selectedMustache}
                      onChange={(e) => {
                        setSelectedMustache(e.target.value);
                        setLookbookSavedId(null);
                      }}
                      className="w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2.5 text-xs font-medium text-[#20211F] focus:border-[#737A66] focus:outline-none"
                    >
                      {MUSTACHE_STYLE_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Optional Hair Tone Accent + Barber Notes */}
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="tryon-tone-select"
                      className="block text-[11px] font-semibold text-[#20211F]"
                    >
                      Tone Harmony (On-Device)
                    </label>
                    <select
                      id="tryon-tone-select"
                      value={studioTintHex}
                      onChange={(e) => setStudioTintHex(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-2.5 py-2 text-xs text-[#20211F]"
                    >
                      {HAIR_COLOR_PRESETS.map((p) => (
                        <option key={p.name} value={p.hex}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="tryon-custom-notes"
                      className="block text-[11px] font-semibold text-[#20211F]"
                    >
                      Barber Notes (Optional)
                    </label>
                    <input
                      id="tryon-custom-notes"
                      type="text"
                      maxLength={240}
                      value={customNotes}
                      onChange={(e) => setCustomNotes(e.target.value)}
                      placeholder="e.g. keep temples tapered"
                      className="mt-1 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-2.5 py-2 text-xs text-[#20211F] placeholder:text-[#5F5E57]"
                    />
                  </div>
                </div>

                {/* Selected Spec Mini Summary */}
                {selectedHairstyle && (
                  <div className="rounded-2xl border border-[#E7E3DA] bg-[#FCFBF8] p-3 text-[11px] text-[#5F5E57]">
                    <p className="font-semibold text-[#20211F]">
                      Barber Spec: {selectedHairstyle.barberSpec.topLength} ·{" "}
                      {selectedHairstyle.barberSpec.fadeType}
                    </p>
                    <p className="mt-0.5 line-clamp-2">
                      Sides: {selectedHairstyle.barberSpec.sideStyle} · Beard: {selectedBeardName}
                    </p>
                  </div>
                )}

                {/* Consent & Provider Honesty Box */}
                {capabilities?.providerConfigured ? (
                  <div className="space-y-2.5 rounded-2xl border border-[#737A66]/30 bg-[#737A66]/10 p-3.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#20211F]">
                        <ShieldCheck className="h-4 w-4 text-[#737A66]" aria-hidden="true" />
                        External Provider: {capabilities.activeProviderName}
                      </span>
                      <span className="shrink-0 whitespace-nowrap text-[11px] font-semibold text-[#737A66]">
                        {capabilities.remainingToday}/{capabilities.dailyLimit} left today
                      </span>
                    </div>
                    {!capabilities.hasExternalConsentForSession && (
                      <div className="space-y-2">
                        <p className="text-[11px] leading-relaxed text-[#5F5E57]">
                          Opt-in consent is required before sending a resized (512px) portrait to the external generator.
                        </p>
                        <button
                          type="button"
                          disabled={savingConsent}
                          onClick={grantExternalConsentForSession}
                          className="rounded-full border border-[#737A66] bg-white px-3 py-1 text-[11px] font-semibold text-[#20211F] hover:bg-[#F7F5F0]"
                        >
                          {savingConsent
                            ? "Recording Consent..."
                            : "Grant External Try-On Consent"}
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex items-start gap-2 rounded-2xl border border-[#E7E3DA] bg-[#F7F5F0] p-3 text-[11px] leading-relaxed text-[#5F5E57]">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#737A66]" aria-hidden="true" />
                    <span>
                      <strong className="text-[#20211F]">On-Device MediaPipe Colour-Tint Fallback Active:</strong>{" "}
                      Live generative hairstyle synthesis (<code className="font-mono text-[#20211F]">ENABLE_EXPERIMENTAL_FLUX2_TRYON</code>) is off in this environment, so in-browser segmentation adjusts hair tone only without reshaping 3D hair or beard geometry.
                    </span>
                  </div>
                )}

                {/* Primary Actions */}
                <div className="space-y-2">
                  {capabilities?.providerConfigured ? (
                    <>
                      <button
                        type="button"
                        disabled={
                          processing ||
                          !sourceUrl ||
                          (!selectedHairstyle && !activeCelebrity) ||
                          !capabilities.hasExternalConsentForSession
                        }
                        onClick={runGenerativeTryOn}
                        className="flex w-full items-center justify-center gap-2 rounded-full bg-[#242521] px-5 py-3 text-sm font-semibold text-[#F7F5F0] transition-colors hover:bg-[#2F312B] disabled:opacity-50"
                      >
                        {processing && (
                          <Loader2 className="h-4 w-4 animate-spin text-[#B69A70]" aria-hidden="true" />
                        )}
                        <Sparkles className="h-4 w-4 text-[#B69A70]" aria-hidden="true" />
                        {activeCelebrity
                          ? `Generate ${activeCelebrity.name} Look (FLUX.2)`
                          : selectionMode === "auto"
                          ? "Render Auto AI Look A (FLUX.2)"
                          : "Render Photorealistic AI Look (FLUX.2)"}
                      </button>
                      <button
                        type="button"
                        disabled={processing || !sourceUrl || !selectedHairstyle}
                        onClick={runOnDeviceStylePreview}
                        className="flex w-full items-center justify-center gap-2 rounded-full border border-[#E7E3DA] bg-[#FCFBF8] px-5 py-2.5 text-xs font-semibold text-[#20211F] transition-colors hover:border-[#B69A70] disabled:opacity-50"
                      >
                        Run Instant On-Device Preview (No Quota)
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={processing || !sourceUrl || !selectedHairstyle}
                        onClick={runOnDeviceStylePreview}
                        className="flex w-full items-center justify-center gap-2 rounded-full bg-[#242521] px-5 py-3 text-sm font-semibold text-[#F7F5F0] transition-colors hover:bg-[#2F312B] disabled:opacity-50"
                      >
                        {processing && (
                          <Loader2 className="h-4 w-4 animate-spin text-[#B69A70]" aria-hidden="true" />
                        )}
                        Preview Style &amp; Tone On-Device
                      </button>
                      <button
                        type="button"
                        disabled={processing || !sourceUrl || !selectedHairstyle}
                        onClick={openLinkedBarberCard}
                        className="flex w-full items-center justify-center gap-2 rounded-full border border-[#B69A70] bg-[#B69A70]/15 px-5 py-2.5 text-xs font-semibold text-[#20211F] transition-colors hover:bg-[#B69A70]/25 disabled:opacity-50"
                      >
                        <ClipboardList className="h-3.5 w-3.5 text-[#737A66]" aria-hidden="true" />
                        Open Paired Barber Card
                      </button>
                    </>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <Palette className="h-4 w-4 text-[#737A66]" aria-hidden="true" />
                  <h2 className="font-display text-lg font-semibold text-[#20211F]">
                    Instant Hair Colour Preview
                  </h2>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {HAIR_COLOR_PRESETS.filter((p) => Boolean(p.hex)).map((c) => (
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
                  {processing && (
                    <Loader2 className="h-4 w-4 animate-spin text-[#B69A70]" aria-hidden="true" />
                  )}
                  {processing ? statusLabel || "Applying Hair Shade..." : "Apply Hair Colour"}
                </button>
              </>
            )}

            {notice && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-xl border border-[#737A66]/30 bg-[#737A66]/10 p-3 text-xs text-[#20211F]"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#737A66]" aria-hidden="true" />
                <div className="space-y-1">
                  <p>{notice}</p>
                  {lookbookSavedId && (
                    <Link
                      href="/saved#lookbook"
                      className="inline-block font-semibold text-[#737A66] underline underline-offset-4"
                    >
                      View in Saved Try-On Previews →
                    </Link>
                  )}
                </div>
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

            <Link
              href={`/salons?category=${selectedHairstyle?.category === "women_hair" ? "womens" : "mens"}`}
              className="flex w-full items-center justify-center gap-2 rounded-full border border-[#B69A70]/55 bg-[#B69A70]/15 px-4 py-2.5 text-xs font-semibold text-[#20211F] transition hover:bg-[#B69A70]/25"
            >
              Book This Look at a Pakistan Salon →
            </Link>

            <p className="text-[11px] leading-relaxed text-[#5F5E57]">
              <strong className="text-[#20211F]">Disclaimer:</strong> Preview for visualization only;
              actual results depend on natural hair density, texture, and growth patterns.
            </p>
          </div>

          {activeCelebrity && (
            <div className="space-y-3 rounded-3xl border border-[#E7E3DA] bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Scissors className="h-4 w-4 text-[#565C4B]" aria-hidden="true" />
                  <h3 className="font-display text-base font-semibold text-[#20211F]">
                    {activeCelebrity.name} Barber Cutting Guide
                  </h3>
                </div>
                <span className="rounded-full bg-[#F7F5F0] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#565C4B]">
                  Blueprint
                </span>
              </div>

              <dl className="space-y-2 text-xs text-[#4E4E48]">
                <div>
                  <dt className="font-semibold text-[#20211F]">Clipper Guards / Sides</dt>
                  <dd>{activeCelebrity.barberBlueprint.clipperGuards}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-[#20211F]">Top Scissor Technique</dt>
                  <dd>{activeCelebrity.barberBlueprint.topScissorTechnique}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-[#20211F]">Hairline &amp; Nape</dt>
                  <dd>{activeCelebrity.barberBlueprint.hairlineNapeDetails}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-[#20211F]">Beard / Finishing</dt>
                  <dd>{activeCelebrity.barberBlueprint.beardMustacheTrim}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-[#20211F]">Styling Products</dt>
                  <dd>{activeCelebrity.barberBlueprint.stylingProducts}</dd>
                </div>
              </dl>

              <div className="rounded-xl border border-[#B69A70]/40 bg-[#F7F3EA] p-3 text-xs">
                <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#6C5839]">
                  <MessageSquareQuote className="h-3.5 w-3.5" aria-hidden="true" />
                  Read This to Your Barber
                </p>
                <p className="mt-1 italic leading-relaxed text-[#20211F]">
                  &ldquo;{activeCelebrity.barberBlueprint.readThisToBarber}&rdquo;
                </p>
              </div>

              <button
                type="button"
                onClick={openLinkedBarberCard}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#242521] px-4 py-2.5 text-xs font-semibold text-[#F7F5F0] transition hover:bg-[#2F312B]"
              >
                <ClipboardList className="h-3.5 w-3.5 text-[#B69A70]" aria-hidden="true" />
                Save / Print / QR-Share Celebrity Barber Card
              </button>
            </div>
          )}
        </div>
      </div>

      <BarberCardModal style={activeBarberCard} onClose={() => setActiveBarberCard(null)} />
    </div>
  );
}
