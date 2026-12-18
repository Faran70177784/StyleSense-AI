import { z } from "zod";
import {
  RECOMMENDATION_EXPLANATION_PROMPT,
  EXPLANATION_PROMPT_VERSION,
  EXPLANATION_MAX_TOKENS,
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
  const start = rawText.indexOf("{");
  const end = rawText.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("No JSON object found in model output.");
  }
  return JSON.parse(rawText.slice(start, end + 1));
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
