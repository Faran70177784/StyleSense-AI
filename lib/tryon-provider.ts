/**
 * Provider-agnostic Virtual Try-On interface so image-editing models/APIs can be
 * swapped without changing route handlers or UI components.
 *
 * IMPORTANT ARCHITECTURAL NOTES:
 * - Deprecated @cf/runwayml/stable-diffusion-v1-5-inpainting is NOT used.
 * - @cf/black-forest-labs/flux-2-klein-4b accepts multipart/form-data with reference
 *   image input (input_image_0, <= 512x512). It does NOT accept binary inpainting masks.
 * - Experimental generative try-on is DISABLED BY DEFAULT unless explicitly enabled via
 *   ENABLE_EXPERIMENTAL_FLUX2_TRYON=true AND valid Cloudflare credentials are configured.
 * - Browser-side MediaPipe Hair Segmenter + Canvas recolouring works with zero external API calls.
 */

export interface TryOnEditInput {
  imageBuffer: Buffer; // <= 512x512 JPEG/PNG portrait
  mimeType: "image/jpeg" | "image/png";
  prompt: string;
  width?: number;
  height?: number;
}

export interface TryOnProviderResult {
  imageBuffer: Buffer;
  providerName: "cloudflare-flux2-klein-4b";
  latencyMs: number;
}

export interface TryOnProvider {
  readonly name: "cloudflare-flux2-klein-4b";
  readonly isExperimental: boolean;
  isConfigured(): boolean;
  generateEdit(input: TryOnEditInput): Promise<TryOnProviderResult>;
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

/**
 * Cloudflare Workers AI — @cf/black-forest-labs/flux-2-klein-4b (Apache 2.0)
 * Experimental multi-reference image editing via multipart/form-data (input_image_0 <= 512x512).
 * Does NOT claim binary-mask inpainting. Free tier: 10,000 Neurons/day with Zero Data Retention.
 */
export class CloudflareFlux2Klein4BProvider implements TryOnProvider {
  readonly name = "cloudflare-flux2-klein-4b" as const;
  readonly isExperimental = true;

  isEnabled(): boolean {
    return process.env.ENABLE_EXPERIMENTAL_FLUX2_TRYON === "true";
  }

  isConfigured(): boolean {
    return Boolean(
      this.isEnabled() &&
        process.env.CLOUDFLARE_ACCOUNT_ID?.trim() &&
        process.env.CLOUDFLARE_API_TOKEN?.trim()
    );
  }

  async generateEdit(input: TryOnEditInput): Promise<TryOnProviderResult> {
    if (!this.isEnabled()) {
      throw new TryOnProviderError(
        "TRYON_DISABLED",
        "Experimental generative hairstyle/beard editing (FLUX.2 Klein 4B) is disabled by default. Use the instant browser-based hair-colour preview, or enable ENABLE_EXPERIMENTAL_FLUX2_TRYON=true with valid Cloudflare credentials.",
        503
      );
    }

    const accountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
    const apiToken = process.env.CLOUDFLARE_API_TOKEN?.trim();
    if (!accountId || !apiToken) {
      throw new TryOnProviderError(
        "TRYON_NOT_CONFIGURED",
        "Cloudflare Workers AI credentials are not configured on the server. Instant browser hair-colour preview remains available.",
        503
      );
    }

    const url = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(
      accountId
    )}/ai/run/@cf/black-forest-labs/flux-2-klein-4b`;

    const startedAt = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 28000);

    try {
      const form = new FormData();
      form.append(
        "prompt",
        `Keep the person's facial identity, expression, skin tone, and lighting consistent with the reference portrait. Apply only this grooming change: ${input.prompt}. Natural salon photography, realistic hair texture.`
      );
      form.append("width", String(Math.min(512, input.width ?? 512)));
      form.append("height", String(Math.min(512, input.height ?? 512)));
      const ext = input.mimeType === "image/png" ? "png" : "jpg";
      const blob = new Blob([new Uint8Array(input.imageBuffer)], { type: input.mimeType });
      form.append("input_image_0", blob, `portrait.${ext}`);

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
          "Free-tier daily generative try-on quota has been reached. Try again after UTC midnight or use instant browser hair-colour preview.",
          429
        );
      }

      if (!res.ok) {
        console.error("Cloudflare FLUX.2 Klein 4B error status:", res.status);
        throw new TryOnProviderError(
          "TRYON_PROVIDER_ERROR",
          "Experimental generative preview failed. Please retry or use instant browser hair-colour preview.",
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
          latencyMs: Date.now() - startedAt,
        };
      }

      const arrayBuffer = await res.arrayBuffer();
      return {
        imageBuffer: Buffer.from(arrayBuffer),
        providerName: this.name,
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

export function getActiveTryOnProvider(): TryOnProvider {
  return new CloudflareFlux2Klein4BProvider();
}
