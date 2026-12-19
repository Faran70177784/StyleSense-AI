/**
 * Provider-agnostic Virtual Try-On interface so image-editing models/APIs can be
 * swapped without changing route handlers or UI components.
 *
 * IMPORTANT ARCHITECTURAL NOTES:
 * - Priority #1 (zero-budget free tier): Cloudflare Workers AI `@cf/black-forest-labs/flux-2-klein-4b`
 *   (10,000 Neurons/day, Zero Data Retention; accepts reference portrait input <= 512x512).
 * - Optional paid/BYOK upgrades via `TRYON_API_KEY`: Replicate (`lucataco/instantid`) or
 *   fal.ai (`fal-ai/flux-dev/image-to-image`) when explicitly enabled and funded.
 * - Deprecated `@cf/runwayml/stable-diffusion-v1-5-inpainting` is NOT used.
 * - Experimental generative try-on is DISABLED BY DEFAULT unless explicitly enabled via
 *   `ENABLE_EXPERIMENTAL_FLUX2_TRYON=true` AND valid provider credentials are configured.
 * - Browser-side MediaPipe Hair Segmenter + Canvas preview works cleanly with zero external API calls.
 */

export type TryOnProviderName =
  | "cloudflare-flux2-klein-4b"
  | "replicate-instantid"
  | "fal-flux-dev";

export interface TryOnEditInput {
  imageBuffer: Buffer;
  mimeType: "image/jpeg" | "image/png";
  referenceImageBuffer?: Buffer;
  referenceMimeType?: "image/jpeg" | "image/png";
  prompt: string;
  width?: number;
  height?: number;
}

export interface TryOnProviderResult {
  imageBuffer: Buffer;
  providerName: TryOnProviderName;
  modelUsed: string;
  latencyMs: number;
}

export interface TryOnProvider {
  readonly name: TryOnProviderName;
  readonly modelUsed: string;
  readonly isExperimental: boolean;
  isConfigured(): boolean;
  generateEdit(input: TryOnEditInput): Promise<TryOnProviderResult>;
}

export interface TryOnCapabilities {
  externalEnabled: boolean;
  providerConfigured: boolean;
  activeProviderName: TryOnProviderName | null;
  activeModelName: string | null;
}

export class TryOnProviderError extends Error {
  code:
    | "TRYON_DISABLED"
    | "TRYON_NOT_CONFIGURED"
    | "TRYON_QUOTA_EXCEEDED"
    | "TRYON_TIMEOUT"
    | "TRYON_PROVIDER_ERROR";
  status: number;

  constructor(
    code:
      | "TRYON_DISABLED"
      | "TRYON_NOT_CONFIGURED"
      | "TRYON_QUOTA_EXCEEDED"
      | "TRYON_TIMEOUT"
      | "TRYON_PROVIDER_ERROR",
    message: string,
    status = 502
  ) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

export function isExternalTryOnFeatureEnabled(): boolean {
  return process.env.ENABLE_EXPERIMENTAL_FLUX2_TRYON === "true";
}

function formatIdentityPrompt(prompt: string): string {
  if (prompt.trim().toLowerCase().startsWith("a crisp, photorealistic portrait")) {
    return prompt.trim();
  }
  return `Keep the person's facial identity, expression, skin tone, and lighting consistent with the reference portrait. Apply only this grooming change: ${prompt}. Natural salon photography, realistic hair texture.`;
}

/**
 * Cloudflare Workers AI — @cf/black-forest-labs/flux-2-klein-4b (Apache 2.0)
 * Free tier: 10,000 Neurons/day with Zero Data Retention.
 */
export class CloudflareFlux2Klein4BProvider implements TryOnProvider {
  readonly name = "cloudflare-flux2-klein-4b" as const;
  readonly modelUsed = "@cf/black-forest-labs/flux-2-klein-4b";
  readonly isExperimental = true;

  hasCredentials(): boolean {
    return Boolean(
      process.env.CLOUDFLARE_ACCOUNT_ID?.trim() && process.env.CLOUDFLARE_API_TOKEN?.trim()
    );
  }

  isConfigured(): boolean {
    return isExternalTryOnFeatureEnabled() && this.hasCredentials();
  }

  async generateEdit(input: TryOnEditInput): Promise<TryOnProviderResult> {
    if (!isExternalTryOnFeatureEnabled()) {
      throw new TryOnProviderError(
        "TRYON_DISABLED",
        "External generative hairstyle/beard editing is disabled by default. Use the On-Device Style & Hair Colour preview, or enable ENABLE_EXPERIMENTAL_FLUX2_TRYON=true with valid credentials.",
        503
      );
    }

    const accountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
    const apiToken = process.env.CLOUDFLARE_API_TOKEN?.trim();
    if (!accountId || !apiToken) {
      throw new TryOnProviderError(
        "TRYON_NOT_CONFIGURED",
        "Cloudflare Workers AI credentials are not configured on the server. On-Device Style & Hair Colour preview remains available.",
        503
      );
    }

    const url = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(
      accountId
    )}/ai/run/${this.modelUsed}`;

    const startedAt = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 28000);

    try {
      const form = new FormData();
      form.append("prompt", formatIdentityPrompt(input.prompt));
      form.append("width", String(Math.min(512, input.width ?? 512)));
      form.append("height", String(Math.min(512, input.height ?? 512)));
      const ext = input.mimeType === "image/png" ? "png" : "jpg";
      const blob = new Blob([new Uint8Array(input.imageBuffer)], { type: input.mimeType });
      form.append("input_image_0", blob, `portrait.${ext}`);

      if (input.referenceImageBuffer && input.referenceImageBuffer.length > 0) {
        const refMime = input.referenceMimeType ?? "image/jpeg";
        const refExt = refMime === "image/png" ? "png" : "jpg";
        const refBlob = new Blob([new Uint8Array(input.referenceImageBuffer)], { type: refMime });
        form.append("input_image_1", refBlob, `celebrity-reference.${refExt}`);
      }

      const res = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiToken}`,
        },
        signal: controller.signal,
        body: form,
      });

      if (res.status === 429) {
        throw new TryOnProviderError(
          "TRYON_QUOTA_EXCEEDED",
          "Free-tier daily generative try-on quota has been reached. Try again after UTC midnight or use On-Device Style & Hair Colour preview.",
          429
        );
      }

      if (!res.ok) {
        console.error("Cloudflare FLUX.2 Klein 4B error status:", res.status);
        throw new TryOnProviderError(
          "TRYON_PROVIDER_ERROR",
          "External generative preview failed. Please retry or use On-Device Style & Hair Colour preview.",
          502
        );
      }

      const contentType = res.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        const payload = (await res.json()) as { result?: { image?: string } };
        const base64Image = payload?.result?.image;
        if (!base64Image) {
          throw new TryOnProviderError(
            "TRYON_PROVIDER_ERROR",
            "Generative provider returned an empty image payload.",
            502
          );
        }
        return {
          imageBuffer: Buffer.from(base64Image, "base64"),
          providerName: this.name,
          modelUsed: this.modelUsed,
          latencyMs: Date.now() - startedAt,
        };
      }

      const arrayBuffer = await res.arrayBuffer();
      return {
        imageBuffer: Buffer.from(arrayBuffer),
        providerName: this.name,
        modelUsed: this.modelUsed,
        latencyMs: Date.now() - startedAt,
      };
    } catch (err) {
      if (err instanceof TryOnProviderError) throw err;
      if (err instanceof Error && err.name === "AbortError") {
        throw new TryOnProviderError(
          "TRYON_TIMEOUT",
          "Experimental generative preview timed out. Please retry with a smaller portrait.",
          504
        );
      }
      throw new TryOnProviderError(
        "TRYON_PROVIDER_ERROR",
        "Unable to reach experimental generative try-on provider.",
        502
      );
    } finally {
      clearTimeout(timer);
    }
  }
}

/**
 * Optional BYOK Adapter supporting fal.ai (`fal-ai/flux-dev/image-to-image`) or
 * Replicate (`lucataco/instantid`) via `process.env.TRYON_API_KEY`.
 * Strictly inactive unless `ENABLE_EXPERIMENTAL_FLUX2_TRYON=true` AND `TRYON_API_KEY` is set.
 */
export class ExternalApiKeyTryOnProvider implements TryOnProvider {
  readonly isExperimental = true;

  private resolveVariant(): { name: "replicate-instantid" | "fal-flux-dev"; modelUsed: string } {
    const mode = process.env.TRYON_PROVIDER?.trim().toLowerCase();
    const key = process.env.TRYON_API_KEY?.trim() || "";
    if (mode === "replicate" || key.startsWith("r8_")) {
      return { name: "replicate-instantid", modelUsed: "lucataco/instantid" };
    }
    return { name: "fal-flux-dev", modelUsed: "fal-ai/flux-dev/image-to-image" };
  }

  get name(): "replicate-instantid" | "fal-flux-dev" {
    return this.resolveVariant().name;
  }

  get modelUsed(): string {
    return this.resolveVariant().modelUsed;
  }

  hasCredentials(): boolean {
    return Boolean(process.env.TRYON_API_KEY?.trim());
  }

  isConfigured(): boolean {
    return isExternalTryOnFeatureEnabled() && this.hasCredentials();
  }

  private async fetchResultImage(remoteUrl: string, signal: AbortSignal): Promise<Buffer> {
    const parsedUrl = new URL(remoteUrl);
    if (parsedUrl.protocol !== "https:") {
      throw new TryOnProviderError(
        "TRYON_PROVIDER_ERROR",
        "Provider returned an unsafe non-HTTPS image URL.",
        502
      );
    }
    const imgRes = await fetch(remoteUrl, { signal });
    if (!imgRes.ok) {
      throw new TryOnProviderError(
        "TRYON_PROVIDER_ERROR",
        "Could not retrieve generated image from provider CDN.",
        502
      );
    }
    return Buffer.from(await imgRes.arrayBuffer());
  }

  async generateEdit(input: TryOnEditInput): Promise<TryOnProviderResult> {
    if (!isExternalTryOnFeatureEnabled()) {
      throw new TryOnProviderError(
        "TRYON_DISABLED",
        "External generative try-on is disabled (`ENABLE_EXPERIMENTAL_FLUX2_TRYON=false`). Use On-Device preview instead.",
        503
      );
    }
    const apiKey = process.env.TRYON_API_KEY?.trim();
    if (!apiKey) {
      throw new TryOnProviderError(
        "TRYON_NOT_CONFIGURED",
        "TRYON_API_KEY is not configured on the server.",
        503
      );
    }

    const variant = this.resolveVariant();
    const startedAt = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 28000);
    const dataUri = `data:${input.mimeType};base64,${input.imageBuffer.toString("base64")}`;
    const prompt = formatIdentityPrompt(input.prompt);

    try {
      if (variant.name === "replicate-instantid") {
        const res = await fetch("https://api.replicate.com/v1/models/lucataco/instantid/predictions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
            Prefer: "wait=25",
          },
          signal: controller.signal,
          body: JSON.stringify({
            input: {
              image: dataUri,
              prompt,
              negative_prompt: "blurry, distorted face, extra limbs, low quality, cartoon",
              guidance_scale: 5,
              ip_adapter_scale: 0.85,
              controlnet_conditioning_scale: 0.8,
            },
          }),
        });

        if (res.status === 429) {
          throw new TryOnProviderError("TRYON_QUOTA_EXCEEDED", "External provider quota reached.", 429);
        }
        if (!res.ok) {
          console.error("Replicate InstantID error status:", res.status);
          throw new TryOnProviderError("TRYON_PROVIDER_ERROR", "External try-on provider failed.", 502);
        }
        const json = (await res.json()) as { output?: string | string[] };
        const outputUrl = Array.isArray(json.output) ? json.output[0] : json.output;
        if (!outputUrl) {
          throw new TryOnProviderError(
            "TRYON_TIMEOUT",
            "Replicate prediction did not return an image within the synchronous window.",
            504
          );
        }
        const imageBuffer = await this.fetchResultImage(outputUrl, controller.signal);
        return {
          imageBuffer,
          providerName: variant.name,
          modelUsed: variant.modelUsed,
          latencyMs: Date.now() - startedAt,
        };
      }

      // fal.ai fal-flux-dev/image-to-image
      const falRes = await fetch("https://fal.run/fal-ai/flux-dev/image-to-image", {
        method: "POST",
        headers: {
          Authorization: `Key ${apiKey}`,
          "Content-Type": "application/json",
        },
        signal: controller.signal,
        body: JSON.stringify({
          image_url: dataUri,
          prompt,
          strength: 0.68,
          guidance_scale: 3.5,
          num_inference_steps: 24,
        }),
      });

      if (falRes.status === 429) {
        throw new TryOnProviderError("TRYON_QUOTA_EXCEEDED", "External provider quota reached.", 429);
      }
      if (!falRes.ok) {
        console.error("fal.ai FLUX Dev error status:", falRes.status);
        throw new TryOnProviderError("TRYON_PROVIDER_ERROR", "External try-on provider failed.", 502);
      }
      const falJson = (await falRes.json()) as { images?: Array<{ url?: string }> };
      const falUrl = falJson.images?.[0]?.url;
      if (!falUrl) {
        throw new TryOnProviderError("TRYON_PROVIDER_ERROR", "fal.ai returned an empty image list.", 502);
      }
      const imageBuffer = await this.fetchResultImage(falUrl, controller.signal);
      return {
        imageBuffer,
        providerName: variant.name,
        modelUsed: variant.modelUsed,
        latencyMs: Date.now() - startedAt,
      };
    } catch (err) {
      if (err instanceof TryOnProviderError) throw err;
      if (err instanceof Error && err.name === "AbortError") {
        throw new TryOnProviderError(
          "TRYON_TIMEOUT",
          "External generative try-on timed out. Please try again.",
          504
        );
      }
      throw new TryOnProviderError(
        "TRYON_PROVIDER_ERROR",
        "Unable to reach external generative try-on provider.",
        502
      );
    } finally {
      clearTimeout(timer);
    }
  }
}

/**
 * Selects active external TryOnProvider following zero-budget priority:
 * 1. Cloudflare FLUX.2 Klein 4B (free tier) when configured
 * 2. TRYON_API_KEY adapter (fal-flux-dev or replicate-instantid) when configured
 * 3. Unconfigured Cloudflare provider placeholder (honest TRYON_DISABLED response)
 */
export function getActiveTryOnProvider(): TryOnProvider {
  const cloudflare = new CloudflareFlux2Klein4BProvider();
  if (cloudflare.hasCredentials()) {
    return cloudflare;
  }
  const externalKey = new ExternalApiKeyTryOnProvider();
  if (externalKey.hasCredentials()) {
    return externalKey;
  }
  return cloudflare;
}

export function getTryOnCapabilities(): TryOnCapabilities {
  const externalEnabled = isExternalTryOnFeatureEnabled();
  const provider = getActiveTryOnProvider();
  const providerConfigured = provider.isConfigured();
  return {
    externalEnabled,
    providerConfigured,
    activeProviderName: providerConfigured ? provider.name : null,
    activeModelName: providerConfigured ? provider.modelUsed : null,
  };
}
