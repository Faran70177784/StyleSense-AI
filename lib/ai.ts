import { z } from "zod";
import { buildBarberExecutionBlueprint, buildFaceEnhancementCoach } from "@/lib/recommender";
import {
  RECOMMENDATION_EXPLANATION_PROMPT,
  EXPLANATION_PROMPT_VERSION,
  EXPLANATION_MAX_TOKENS,
  ASSISTANT_PROMPT_VERSION,
  ASSISTANT_MAX_TOKENS,
  STYLIST_ASSISTANT_SYSTEM_PROMPT,
  sanitizeUserAssistantInput,
  buildIdentityPreservingTryOnPrompt,
  type TryOnPromptInput,
} from "@/lib/prompts";
import {
  getActiveTryOnProvider,
  getTryOnCapabilities,
  type TryOnEditInput,
  type TryOnProvider,
  type TryOnProviderResult,
} from "@/lib/tryon-provider";

export { buildIdentityPreservingTryOnPrompt, getTryOnCapabilities, type TryOnPromptInput };

export type AIErrorCode =
  | "AI_NOT_CONFIGURED"
  | "AI_QUOTA_EXCEEDED"
  | "AI_TIMEOUT"
  | "AI_INVALID_OUTPUT"
  | "AI_PROVIDER_ERROR";

export class AIProviderError extends Error {
  code: AIErrorCode;
  status: number;

  constructor(code: AIErrorCode, message: string, status = 502) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0);
}

function getGeminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || "gemini-2.0-flash";
}

function extractJsonObject(rawText: string): unknown {
  const withoutThink = rawText.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  const start = withoutThink.indexOf("{");
  const end = withoutThink.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("No JSON object found in model output.");
  }
  return JSON.parse(withoutThink.slice(start, end + 1));
}

async function callGeminiAPI(
  parts: Array<Record<string, unknown>>,
  maxOutputTokens = 450,
  timeoutMs = 15000
): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new AIProviderError(
      "AI_NOT_CONFIGURED",
      "Gemini API key is not configured on the server. Add GEMINI_API_KEY in .env.local or Vercel Environment Variables.",
      503
    );
  }

  const model = getGeminiModel();
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ role: "user", parts }],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens,
          responseMimeType: "application/json",
        },
      }),
    });

    if (res.status === 429) {
      throw new AIProviderError(
        "AI_QUOTA_EXCEEDED",
        "The free-tier AI provider quota is temporarily exhausted. Please try again later or enter attributes manually.",
        429
      );
    }

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      console.error("Gemini API error:", res.status, errText.slice(0, 300));
      throw new AIProviderError(
        "AI_PROVIDER_ERROR",
        "The AI analysis service returned an unexpected error. Please retry in a moment.",
        502
      );
    }

    const data = await res.json();
    const text: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      throw new AIProviderError(
        "AI_INVALID_OUTPUT",
        "The AI service returned an empty response.",
        502
      );
    }
    return text;
  } catch (err) {
    if (err instanceof AIProviderError) throw err;
    if (err instanceof Error && err.name === "AbortError") {
      throw new AIProviderError(
        "AI_TIMEOUT",
        "The AI analysis request timed out. Please try again.",
        504
      );
    }
    console.error("Gemini network failure:", err);
    throw new AIProviderError(
      "AI_PROVIDER_ERROR",
      "Unable to reach the AI analysis service. Please try again shortly.",
      502
    );
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Privacy safeguard: StyleSense AI does NOT transmit raw customer photographs to
 * Gemini Free Tier because Google's Free Tier terms permit data use for model improvement.
 * Gemini is used strictly for optional TEXT-ONLY grounded explanations of pre-ranked
 * catalogue styles, with automatic deterministic fallback when unconfigured.
 */
export const GroundedExplanationsSchema = z.object({
  explanations: z
    .array(
      z.object({
        slug: z.string().min(1),
        explanation: z.string().trim().min(10).max(400),
      })
    )
    .min(1),
});

/**
 * Generates grounded natural-language explanations for pre-ranked catalogue styles.
 * Strictly filters returned entries against allowedSlugs so the LLM can NEVER invent
 * unavailable hairstyles. Returns null on any provider/JSON failure so caller falls back cleanly.
 */
export async function generateGroundedStyleExplanations(input: {
  profile: Record<string, unknown>;
  historySummary?: {
    previousSessionCount: number;
    recentFaceShapes: string[];
    recentTopStyles: string[];
  };
  candidates: Array<{
    slug: string;
    name: string;
    matchScore: number;
    maintenanceLevel: string;
    limitationsNote?: string;
  }>;
}): Promise<{ map: Record<string, string>; modelVersion: string } | null> {
  if (!isGeminiConfigured()) return null;

  const allowedSlugs = new Set(input.candidates.map((c) => c.slug));
  const payload = `${RECOMMENDATION_EXPLANATION_PROMPT}\n\nINPUT_JSON:\n${JSON.stringify(input)}`;

  async function requestAndParse(promptText: string): Promise<Record<string, string> | null> {
    const raw = await callGeminiAPI([{ text: promptText }], EXPLANATION_MAX_TOKENS, 12000);
    const parsed = GroundedExplanationsSchema.safeParse(extractJsonObject(raw));
    if (!parsed.success) {
      throw new Error(`GroundedExplanationsSchema failed: ${parsed.error.issues[0]?.message ?? "invalid"}`);
    }
    const map: Record<string, string> = {};
    for (const item of parsed.data.explanations) {
      if (allowedSlugs.has(item.slug)) {
        map[item.slug] = item.explanation;
      }
    }
    return Object.keys(map).length > 0 ? map : null;
  }

  try {
    const firstAttempt = await requestAndParse(payload);
    if (firstAttempt) {
      return {
        map: firstAttempt,
        modelVersion: `${getGeminiModel()}:${EXPLANATION_PROMPT_VERSION}`,
      };
    }
    throw new Error("Empty grounded slug map on first attempt.");
  } catch (firstErr) {
    // Do not waste retry calls on rate-limit/timeout/not-configured errors; retry once on malformed JSON/schema
    if (
      firstErr instanceof AIProviderError &&
      ["AI_NOT_CONFIGURED", "AI_QUOTA_EXCEEDED", "AI_TIMEOUT"].includes(firstErr.code)
    ) {
      console.warn("Grounded LLM explanation fallback triggered:", firstErr.message);
      return null;
    }

    try {
      const strictRetryPayload =
        `${payload}\n\nSTRICT RETRY INSTRUCTION: Your previous response was invalid JSON or omitted required slugs. ` +
        `Respond ONLY with valid JSON matching {"explanations":[{"slug":"...","explanation":"..."}]} using exact candidate slugs.`;
      const retryAttempt = await requestAndParse(strictRetryPayload);
      if (!retryAttempt) return null;
      return {
        map: retryAttempt,
        modelVersion: `${getGeminiModel()}:${EXPLANATION_PROMPT_VERSION}`,
      };
    } catch (retryErr) {
      console.warn("Grounded LLM explanation retry exhausted; falling back deterministically:", retryErr);
      return null;
    }
  }
}

/**
 * Generates an identity-preserving virtual try-on portrait through the configured
 * external provider (`CloudflareFlux2Klein4BProvider` free tier or optional `TRYON_API_KEY` adapter).
 */
export async function generateIdentityTryOnPreview(
  input: TryOnEditInput,
  providerOverride?: TryOnProvider
): Promise<TryOnProviderResult> {
  const provider = providerOverride ?? getActiveTryOnProvider();
  return provider.generateEdit(input);
}

const optStr = (maxLen: number) =>
  z
    .string()
    .trim()
    .max(maxLen)
    .nullish()
    .transform((v) => (v && v.length > 0 ? v : undefined));

export const AssistantCardDraftSchema = z.object({
  title: z.string().trim().min(2).max(120),
  hairstyleName: z.string().trim().min(2).max(100),
  beardStyleName: optStr(100),
  hairColorTone: optStr(140),
  topStyle: z.string().trim().min(2).max(200),
  topLength: z.string().trim().min(1).max(120),
  sideStyle: z.string().trim().min(2).max(200),
  fadeType: z.string().trim().min(1).max(120),
  backStyle: z.string().trim().min(2).max(200),
  beardDetails: optStr(300),
  stylingInstructions: z.string().trim().min(5).max(800),
  barberNotes: optStr(400),
  barberBlueprint: z
    .object({
      clipperGuardProgression: z.string().trim().min(2).max(300),
      topScissorTechnique: z.string().trim().min(2).max(300),
      hairlineAndNape: z.string().trim().min(2).max(300),
      beardAndMustacheTrim: z.string().trim().min(2).max(300),
      readThisToBarber: z.string().trim().min(5).max(600),
    })
    .nullish()
    .transform((v) => v ?? undefined),
});

export const AssistantOutputSchema = z.object({
  reply: z.string().trim().min(10).max(2500),
  recommendedStyleSlugs: z
    .array(z.string().trim())
    .max(5)
    .nullish()
    .transform((v) => v ?? []),
  actionableSteps: z
    .array(z.string().trim().min(3).max(240))
    .max(6)
    .nullish()
    .transform((v) => v ?? []),
  suggestedCardDraft: AssistantCardDraftSchema.nullish().transform((v) => v ?? undefined),
});

export type AssistantStructuredOutput = z.infer<typeof AssistantOutputSchema>;

export interface StylistAssistantContext {
  latestSessionId?: string | null;
  faceShape: string | null;
  faceConfidencePct?: number | null;
  secondaryFaceShape?: string | null;
  secondaryConfidencePct?: number | null;
  faceRatios?: {
    lengthToWidth?: number;
    foreheadToJaw?: number;
    cheekboneToJaw?: number;
    chinAngleDeg?: number;
  } | null;
  faceEnhancementSummary?: string | null;
  hairTexture: string;
  hairLength: string;
  hairDensity: string;
  maintenanceLevel: string;
  styleVibe: string;
  genderFocus: "mens" | "womens" | "all";
  topRecommendations: Array<{
    slug: string;
    name: string;
    matchScore?: number;
    readThisToBarber?: string;
  }>;
  savedCardNames: string[];
  catalogueStyles: Array<{
    _id?: string;
    slug: string;
    name: string;
    category: string;
    maintenanceLevel: string;
    suitableFaceShapes: string[];
    suitableTextures: string[];
    barberSpec: {
      topStyle: string;
      topLength: string;
      sideStyle: string;
      fadeType: string;
      backStyle: string;
      beardDetails?: string;
      stylingInstructions: string;
    };
  }>;
}

export interface StylistAssistantResult extends AssistantStructuredOutput {
  modelUsed: string;
  source: "cloudflare_llm" | "gemini_llm" | "openai_llm" | "deterministic_fallback";
}

function parseAssistantOutput(rawPayload: unknown, allowedSlugs: Set<string>): AssistantStructuredOutput {
  const obj =
    rawPayload && typeof rawPayload === "object" && !Array.isArray(rawPayload)
      ? rawPayload
      : extractJsonObject(String(rawPayload ?? ""));
  const parsed = AssistantOutputSchema.safeParse(obj);
  if (!parsed.success) {
    throw new Error(`AssistantOutputSchema failed: ${parsed.error.issues[0]?.message ?? "invalid"}`);
  }
  return {
    ...parsed.data,
    recommendedStyleSlugs: parsed.data.recommendedStyleSlugs
      .filter((s) => allowedSlugs.has(s))
      .slice(0, 4),
  };
}

async function callCloudflareTextModel(
  model: string,
  userPrompt: string,
  timeoutMs = 7000
): Promise<unknown> {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
  const apiToken = process.env.CLOUDFLARE_API_TOKEN?.trim();
  if (!accountId || !apiToken) {
    throw new AIProviderError("AI_NOT_CONFIGURED", "Cloudflare credentials unavailable.", 503);
  }

  const endpoint = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(
    accountId
  )}/ai/run/${model}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiToken}`,
        "Content-Type": "application/json",
      },
      signal: controller.signal,
      body: JSON.stringify({
        messages: [
          { role: "system", content: STYLIST_ASSISTANT_SYSTEM_PROMPT },
          { role: "user", content: userPrompt },
        ],
        max_tokens: 480,
        temperature: 0.25,
      }),
    });

    if (res.status === 429) {
      throw new AIProviderError("AI_QUOTA_EXCEEDED", `Cloudflare quota exceeded (HTTP 429)`, 429);
    }
    if (!res.ok) {
      const errBody = (await res.json().catch(() => null)) as {
        errors?: Array<{ code?: number; message?: string }>;
      } | null;
      const cfCode = errBody?.errors?.[0]?.code;
      const cfMsg = errBody?.errors?.[0]?.message?.slice(0, 120);
      const detail = `HTTP ${res.status}${cfCode ? ` code=${cfCode}` : ""}${
        cfMsg ? ` (${cfMsg})` : ""
      }`;
      throw new AIProviderError("AI_PROVIDER_ERROR", detail, 502);
    }

    const payload = (await res.json()) as {
      result?:
        | string
        | {
            response?: unknown;
            choices?: Array<{ message?: { content?: unknown } }>;
          };
      response?: unknown;
      choices?: Array<{ message?: { content?: unknown } }>;
    };

    const output =
      typeof payload?.result === "string"
        ? payload.result
        : payload?.result?.response ??
          payload?.result?.choices?.[0]?.message?.content ??
          payload?.response ??
          payload?.choices?.[0]?.message?.content;

    if (output === undefined || output === null || output === "") {
      throw new AIProviderError("AI_INVALID_OUTPUT", "Empty Cloudflare text response.", 502);
    }
    return output;
  } finally {
    clearTimeout(timer);
  }
}

async function callOpenAITextModel(userPrompt: string, timeoutMs = 14000): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    throw new AIProviderError("AI_NOT_CONFIGURED", "OpenAI key unavailable.", 503);
  }
  const model = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: STYLIST_ASSISTANT_SYSTEM_PROMPT },
          { role: "user", content: userPrompt },
        ],
        max_tokens: ASSISTANT_MAX_TOKENS,
        temperature: 0.3,
        response_format: { type: "json_object" },
      }),
    });
    if (!res.ok) {
      throw new AIProviderError("AI_PROVIDER_ERROR", `OpenAI status ${res.status}`, 502);
    }
    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = json.choices?.[0]?.message?.content;
    if (!text) {
      throw new AIProviderError("AI_INVALID_OUTPUT", "Empty OpenAI response.", 502);
    }
    return text;
  } finally {
    clearTimeout(timer);
  }
}

export function buildDeterministicStylistFallback(
  sanitizedQuery: string,
  context: StylistAssistantContext,
  history: Array<{ role: "user" | "assistant"; content: string }> = []
): StylistAssistantResult {
  const q = sanitizedQuery.toLowerCase();
  const shapeLabel = context.faceShape ? `${context.faceShape} face profile` : "balanced facial profile";
  const textureLabel =
    context.hairTexture && context.hairTexture !== "unknown" ? context.hairTexture : "natural";

  const bySlug = new Map(context.catalogueStyles.map((c) => [c.slug, c]));
  const rankedMatches = context.topRecommendations
    .map((r) => bySlug.get(r.slug))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));
  const hairstylesFirst = context.catalogueStyles.filter((c) => c.category !== "beard");
  const topTwo =
    rankedMatches.length > 0
      ? rankedMatches.slice(0, 2)
      : (hairstylesFirst.length >= 2 ? hairstylesFirst : context.catalogueStyles).slice(0, 2);

  const primary = topTwo[0] ?? context.catalogueStyles[0];
  const secondary = topTwo[1] ?? context.catalogueStyles[1];
  const pickedSlugs = [primary?.slug, secondary?.slug].filter((v): v is string => Boolean(v));
  const primaryBlueprint = primary
    ? buildBarberExecutionBlueprint(
        { name: primary.name, category: primary.category, barberSpec: primary.barberSpec },
        { faceShape: context.faceShape }
      )
    : undefined;
  const coach = buildFaceEnhancementCoach(context.faceShape || "oval", context.faceRatios ?? undefined);
  const ratioNote = context.faceRatios?.lengthToWidth
    ? ` (length-to-width ${context.faceRatios.lengthToWidth.toFixed(2)}, forehead-to-jaw ${(context.faceRatios.foreheadToJaw ?? 1).toFixed(2)})`
    : "";
  const turnNote = history.length > 0 ? " Continuing from our earlier styling notes: " : "";

  if ((q.includes("suit") || q.includes("why")) && primary) {
    const isBeardPrimary =
      primary.category === "beard" || primary.barberSpec.topStyle.toLowerCase().startsWith("n/a");
    const fitSentence = isBeardPrimary
      ? `tailors cheekline geometry (${primary.barberSpec.sideStyle.toLowerCase()}) and chin weight while ${primary.barberSpec.fadeType.toLowerCase()} keeps jawline bulk controlled`
      : `because ${primary.barberSpec.topStyle.toLowerCase()} balances crown proportion while ${primary.barberSpec.sideStyle.toLowerCase()} prevents unwanted width at the temples`;
    return {
      reply: `${turnNote}${primary.name} suits your ${shapeLabel}${ratioNote} ${fitSentence}. With ${textureLabel} hair at ${context.maintenanceLevel} upkeep, it settles cleanly into shape with minimal product.`,
      recommendedStyleSlugs: pickedSlugs,
      actionableSteps: [
        `Proportion fit: ${primary.barberSpec.topLength} works harmoniously with your ${shapeLabel}`,
        `Texture harmony: ${primary.barberSpec.stylingInstructions}`,
        `Taper frame: ${primary.barberSpec.fadeType} keeps ear and temple geometry sharp`,
      ],
      modelUsed: "grounded-stylist-engine-v1.0",
      source: "deterministic_fallback",
    };
  }

  if (q.includes("jawline") || q.includes("enhance") || q.includes("feature")) {
    return {
      reply: `${turnNote}To sharpen your jawline and facial balance for a ${shapeLabel}${ratioNote}, focus structure along three touchpoints: controlled top height, clean cheekline angles, and a crisp two-finger neckline above your Adam's apple. ${coach.actionableTips[2]?.guidance || ""}`,
      recommendedStyleSlugs: pickedSlugs,
      actionableSteps: coach.actionableTips.slice(0, 4).map((t) => `${t.area}: ${t.guidance}`),
      modelUsed: "grounded-stylist-engine-v1.0",
      source: "deterministic_fallback",
    };
  }

  if (q.includes("mustache") || q.includes("fade") || q.includes("long")) {
    return {
      reply: `${turnNote}On a ${shapeLabel}, a ${q.includes("fade") ? (context.faceShape === "oblong" ? "low temple taper (#1.5→#3) avoids over-elongating your vertical proportions compared to a high skin fade" : "low-to-mid #0.5→#2 fade creates clean cheekbone lift without sacrificing top balance") : "cleanly tapered mustache trimmed flush along the upper lip line paired with angled cheek lines sharpens jaw contrast"}.`,
      recommendedStyleSlugs: pickedSlugs,
      actionableSteps: [
        "Set beard cheeklines angled smoothly toward the lip corner",
        "Trim mustache border cleanly just above the top lip line (never overhanging)",
        primary ? `Pair cleanly with ${primary.name} (${primary.barberSpec.fadeType})` : "Keep sideburns blended mid-ear",
      ],
      modelUsed: "grounded-stylist-engine-v1.0",
      source: "deterministic_fallback",
    };
  }

  if (q.includes("routine") || q.includes("morning")) {
    return {
      reply: `For your ${shapeLabel} and ${textureLabel} hair at ${context.maintenanceLevel} upkeep, keep your morning routine under 5 minutes by locking shape during damp drying rather than overloading product. Focusing light hold at the roots preserves natural volume${primary ? ` for cuts like ${primary.name}` : ""}.`,
      recommendedStyleSlugs: pickedSlugs,
      actionableSteps: [
        "Rinse or lightly mist hair until damp (never soaking wet)",
        `Work a pea-sized matte clay or light leave-in suited for ${textureLabel} hair from back to front`,
        "Blow-dry on medium heat for 45–60 seconds to set crown direction, then finish cool",
        "Apply 2 drops of conditioning oil if wearing facial hair",
      ],
      modelUsed: "grounded-stylist-engine-v1.0",
      source: "deterministic_fallback",
    };
  }

  if (q.includes("humidity") || q.includes("frizz") || q.includes("heat")) {
    const lowMaint = context.catalogueStyles
      .filter((s) => s.maintenanceLevel === "low" || s.maintenanceLevel === "medium")
      .slice(0, 2);
    const humiditySlugs =
      lowMaint.length > 0 ? lowMaint.map((s) => s.slug) : pickedSlugs;
    return {
      reply: `In high humidity, ${textureLabel} hair expands most along tapered edges and loose fringes. Shorter structured silhouettes with anti-humidity matte paste or lightweight cream hold their outline longer without collapsing mid-day.`,
      recommendedStyleSlugs: humiditySlugs,
      actionableSteps: [
        "Ask for subtle weight removal / point-cutting on the crown rather than overly wispy thinning",
        "Lock cuticle moisture with a small amount of argan leave-in before applying styling clay",
        "Avoid heavy water-based gels that reactivate with sweat or damp air",
      ],
      modelUsed: "grounded-stylist-engine-v1.0",
      source: "deterministic_fallback",
    };
  }

  if (q.includes("compare") && primary && secondary) {
    return {
      reply: `Between ${primary.name} (${primary.maintenanceLevel} upkeep) and ${secondary.name} (${secondary.maintenanceLevel} upkeep), ${primary.name} prioritizes ${primary.barberSpec.topStyle.toLowerCase()} with ${primary.barberSpec.fadeType.toLowerCase()}, while ${secondary.name} gives ${secondary.barberSpec.topLength} on top for extra styling versatility on your ${shapeLabel}.`,
      recommendedStyleSlugs: pickedSlugs,
      actionableSteps: [
        `Pick ${primary.name} if you want faster daily styling (${primary.barberSpec.stylingInstructions})`,
        `Pick ${secondary.name} if you prefer slightly more top movement (${secondary.barberSpec.topLength})`,
        "Save your preferred option below as a Consultation Card with your custom notes",
      ],
      suggestedCardDraft: {
        title: `${primary.name} — Custom Plan`,
        hairstyleName: primary.name,
        topStyle: primary.barberSpec.topStyle,
        topLength: primary.barberSpec.topLength,
        sideStyle: primary.barberSpec.sideStyle,
        fadeType: primary.barberSpec.fadeType,
        backStyle: primary.barberSpec.backStyle,
        beardDetails: primary.barberSpec.beardDetails,
        stylingInstructions: primary.barberSpec.stylingInstructions,
        barberNotes: primaryBlueprint?.readThisToBarber || `Tailored for ${shapeLabel} & ${textureLabel} texture`,
        barberBlueprint: primaryBlueprint,
      },
      modelUsed: "grounded-stylist-engine-v1.0",
      source: "deterministic_fallback",
    };
  }

  if (primary) {
    return {
      reply: `${turnNote}Based on your ${shapeLabel} and ${textureLabel} hair (${context.maintenanceLevel} maintenance), tell your barber: ${primaryBlueprint?.readThisToBarber || `request a ${primary.name} with ${primary.barberSpec.topLength} on top and ${primary.barberSpec.fadeType}.`}`,
      recommendedStyleSlugs: pickedSlugs,
      actionableSteps: [
        `Guards: ${primaryBlueprint?.clipperGuardProgression || primary.barberSpec.fadeType}`,
        `Top scissors: ${primaryBlueprint?.topScissorTechnique || `${primary.barberSpec.topStyle} (${primary.barberSpec.topLength})`}`,
        `Hairline & nape: ${primaryBlueprint?.hairlineAndNape || primary.barberSpec.backStyle}`,
        `Daily finish: ${primary.barberSpec.stylingInstructions}`,
      ],
      suggestedCardDraft: {
        title: `${primary.name} — Chair Guide`,
        hairstyleName: primary.name,
        topStyle: primary.barberSpec.topStyle,
        topLength: primary.barberSpec.topLength,
        sideStyle: primary.barberSpec.sideStyle,
        fadeType: primary.barberSpec.fadeType,
        backStyle: primary.barberSpec.backStyle,
        beardDetails: primary.barberSpec.beardDetails,
        stylingInstructions: primary.barberSpec.stylingInstructions,
        barberNotes: primaryBlueprint?.readThisToBarber || `Prepared for ${shapeLabel}; verify cowlick direction before cutting.`,
        barberBlueprint: primaryBlueprint,
      },
      modelUsed: "grounded-stylist-engine-v1.0",
      source: "deterministic_fallback",
    };
  }

  return {
    reply: `For your ${shapeLabel}, aim for proportions that balance crown height and clean temple framing while matching your ${context.maintenanceLevel} daily upkeep target.`,
    recommendedStyleSlugs: [],
    actionableSteps: [
      "Complete or review an analysis session to lock face-shape proportions",
      "Explore curated styles in the Hairstyle & Beard Catalogues",
      "Save your preferred cut to a printable Barber Reference Card",
    ],
    modelUsed: "grounded-stylist-engine-v1.0",
    source: "deterministic_fallback",
  };
}

/**
 * Generates a context-grounded, Zod-validated AI Stylist reply.
 * Priority:
 * 1. Cloudflare Workers AI text model (@cf/zai-org/glm-4.7-flash -> @cf/google/gemma-4-26b-a4b-it)
 * 2. Gemini text-only API (GEMINI_API_KEY)
 * 3. OpenAI text-only API (OPENAI_API_KEY)
 * 4. Honest deterministic Grounded Stylist Engine fallback
 */
export async function generateGroundedStylistReply(input: {
  userMessage: string;
  history: Array<{ role: "user" | "assistant"; content: string }>;
  context: StylistAssistantContext;
}): Promise<StylistAssistantResult> {
  const sanitized = sanitizeUserAssistantInput(input.userMessage);
  const allowedSlugs = new Set(input.context.catalogueStyles.map((s) => s.slug));

  const compactContext = {
    faceShape: input.context.faceShape,
    faceConfidencePct: input.context.faceConfidencePct ?? undefined,
    secondaryFaceShape: input.context.secondaryFaceShape ?? undefined,
    secondaryConfidencePct: input.context.secondaryConfidencePct ?? undefined,
    faceRatios: input.context.faceRatios ?? undefined,
    faceEnhancementSummary: input.context.faceEnhancementSummary ?? undefined,
    hairTexture: input.context.hairTexture,
    hairLength: input.context.hairLength,
    hairDensity: input.context.hairDensity,
    maintenanceLevel: input.context.maintenanceLevel,
    styleVibe: input.context.styleVibe,
    genderFocus: input.context.genderFocus,
    topRecommendations: input.context.topRecommendations.slice(0, 4),
    savedCardNames: input.context.savedCardNames.slice(0, 4),
    catalogueStyles: input.context.catalogueStyles.slice(0, 8).map((s, idx) =>
      idx < 2
        ? {
            slug: s.slug,
            name: s.name,
            category: s.category,
            maintenanceLevel: s.maintenanceLevel,
            barberSpec: s.barberSpec,
          }
        : {
            slug: s.slug,
            name: s.name,
            category: s.category,
            maintenanceLevel: s.maintenanceLevel,
          }
    ),
  };

  const recentTurns = input.history
    .slice(-6)
    .map((m) => `${m.role.toUpperCase()}: ${sanitizeUserAssistantInput(m.content).slice(0, 260)}`)
    .join("\n");

  const userPrompt =
    `VERIFIED_CONTEXT_JSON:\n${JSON.stringify(compactContext)}\n\n` +
    (recentTurns ? `RECENT_HISTORY:\n${recentTurns}\n\n` : "") +
    `<USER_QUERY>\n${sanitized}\n</USER_QUERY>`;

  // Strict overall LLM wall-clock deadline so Vercel serverless route NEVER hits 504 timeout
  const llmDeadline = Date.now() + 15000;
  const remainingMs = () => llmDeadline - Date.now();

  // 1. Try fast, low-latency Cloudflare Workers AI text models first within the 15s total budget
  if (process.env.CLOUDFLARE_ACCOUNT_ID?.trim() && process.env.CLOUDFLARE_API_TOKEN?.trim()) {
    const configuredPrimary = process.env.CLOUDFLARE_TEXT_MODEL?.trim();
    const configuredSecondary = process.env.CLOUDFLARE_TEXT_FALLBACK_MODEL?.trim();
    const modelsWithCaps: Array<{ model: string; capMs: number }> = [
      ...(configuredPrimary ? [{ model: configuredPrimary, capMs: 10000 }] : []),
      { model: "@cf/meta/llama-3.1-8b-instruct-fast", capMs: 10000 },
      { model: "@cf/meta/llama-3.1-8b-instruct", capMs: 4500 },
      ...(configuredSecondary ? [{ model: configuredSecondary, capMs: 3500 }] : []),
      { model: "@cf/google/gemma-4-26b-a4b-it", capMs: 3000 },
    ];
    const seen = new Set<string>();
    for (const entry of modelsWithCaps) {
      if (seen.has(entry.model)) continue;
      seen.add(entry.model);
      const budget = Math.min(entry.capMs, remainingMs());
      if (budget < 1500) break;
      try {
        const raw = await callCloudflareTextModel(entry.model, userPrompt, budget);
        const parsed = parseAssistantOutput(raw, allowedSlugs);
        return {
          ...parsed,
          modelUsed: `${entry.model}:${ASSISTANT_PROMPT_VERSION}`,
          source: "cloudflare_llm",
        };
      } catch (err) {
        const reason =
          err instanceof AIProviderError
            ? `${err.code}: ${err.message}`
            : err instanceof Error && err.name === "AbortError"
            ? `TIMEOUT (${budget}ms)`
            : err instanceof Error
            ? err.message
            : "Unknown error";
        console.warn(`Cloudflare text assistant (${entry.model}) failed -> ${reason}`);
      }
    }
  }

  // 2. Try Gemini text-only API if budget remains
  if (isGeminiConfigured() && remainingMs() >= 2000) {
    try {
      const raw = await callGeminiAPI(
        [{ text: `${STYLIST_ASSISTANT_SYSTEM_PROMPT}\n\n${userPrompt}` }],
        ASSISTANT_MAX_TOKENS,
        Math.min(6000, remainingMs())
      );
      const parsed = parseAssistantOutput(raw, allowedSlugs);
      return {
        ...parsed,
        modelUsed: `${getGeminiModel()}:${ASSISTANT_PROMPT_VERSION}`,
        source: "gemini_llm",
      };
    } catch (err) {
      console.warn("Gemini text assistant fallback:", err instanceof Error ? err.message : err);
    }
  }

  // 3. Try OpenAI text-only API if budget remains
  if (process.env.OPENAI_API_KEY?.trim() && remainingMs() >= 2000) {
    try {
      const raw = await callOpenAITextModel(userPrompt, Math.min(6000, remainingMs()));
      const parsed = parseAssistantOutput(raw, allowedSlugs);
      const model = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";
      return {
        ...parsed,
        modelUsed: `${model}:${ASSISTANT_PROMPT_VERSION}`,
        source: "openai_llm",
      };
    } catch (err) {
      console.warn("OpenAI text assistant fallback:", err instanceof Error ? err.message : err);
    }
  }

  // 4. Honest deterministic Grounded Stylist Engine fallback
  return buildDeterministicStylistFallback(sanitized, input.context, input.history);
}
