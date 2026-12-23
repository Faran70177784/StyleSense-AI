import { z } from "zod";
import { connectDB, isDatabaseConfigured } from "@/lib/db";
import { SystemConfig } from "@/models/SystemConfig";

export interface SystemConfigDTO {
  enableFluxTryOn: boolean;
  enableAssistant: boolean;
  enableCelebrityLookbook: boolean;
  enablePublicQrSharing: boolean;
  maintenanceBannerEnabled: boolean;
  maintenanceBannerText: string;
  tryOnDailyQuota: number;
  assistantDailyQuota: number;
  updatedByEmail?: string | null;
  updatedAt?: string | null;
}

export const DEFAULT_SYSTEM_CONFIG: SystemConfigDTO = {
  enableFluxTryOn: true,
  enableAssistant: true,
  enableCelebrityLookbook: true,
  enablePublicQrSharing: true,
  maintenanceBannerEnabled: false,
  maintenanceBannerText: "",
  tryOnDailyQuota: Math.min(50, Math.max(1, Number(process.env.DAILY_EXPERIMENTAL_TRYON_LIMIT) || 5)),
  assistantDailyQuota: Math.min(200, Math.max(5, Number(process.env.DAILY_ASSISTANT_MESSAGE_LIMIT) || 30)),
  updatedByEmail: null,
  updatedAt: null,
};

export const SystemConfigPatchSchema = z
  .object({
    enableFluxTryOn: z.boolean().optional(),
    enableAssistant: z.boolean().optional(),
    enableCelebrityLookbook: z.boolean().optional(),
    enablePublicQrSharing: z.boolean().optional(),
    maintenanceBannerEnabled: z.boolean().optional(),
    maintenanceBannerText: z.string().trim().max(280, "Banner text must be 280 characters or fewer.").optional(),
    tryOnDailyQuota: z
      .number()
      .int("Try-on daily quota must be a whole number.")
      .min(1, "Try-on daily quota must be between 1 and 50.")
      .max(50, "Try-on daily quota must be between 1 and 50.")
      .optional(),
    assistantDailyQuota: z
      .number()
      .int("Assistant daily quota must be a whole number.")
      .min(5, "Assistant daily quota must be between 5 and 200.")
      .max(200, "Assistant daily quota must be between 5 and 200.")
      .optional(),
  })
  .strict();

export type SystemConfigPatch = z.infer<typeof SystemConfigPatchSchema>;

let cachedConfig: { value: SystemConfigDTO; expiresAt: number } | null = null;
const CACHE_TTL_MS = 20_000;

export function invalidateSystemConfigCache() {
  cachedConfig = null;
}

export async function getSystemConfig(options?: { bypassCache?: boolean }): Promise<SystemConfigDTO> {
  const now = Date.now();
  if (!options?.bypassCache && cachedConfig && cachedConfig.expiresAt > now) {
    return cachedConfig.value;
  }

  if (!isDatabaseConfigured()) {
    return { ...DEFAULT_SYSTEM_CONFIG };
  }

  try {
    await connectDB();
    let doc = await SystemConfig.findOne({ key: "default" }).lean();
    if (!doc) {
      doc = await SystemConfig.findOneAndUpdate(
        { key: "default" },
        { $setOnInsert: { key: "default", ...DEFAULT_SYSTEM_CONFIG } },
        { upsert: true, new: true }
      ).lean();
    }

    const dto: SystemConfigDTO = {
      enableFluxTryOn: doc?.enableFluxTryOn ?? DEFAULT_SYSTEM_CONFIG.enableFluxTryOn,
      enableAssistant: doc?.enableAssistant ?? DEFAULT_SYSTEM_CONFIG.enableAssistant,
      enableCelebrityLookbook:
        doc?.enableCelebrityLookbook ?? DEFAULT_SYSTEM_CONFIG.enableCelebrityLookbook,
      enablePublicQrSharing:
        doc?.enablePublicQrSharing ?? DEFAULT_SYSTEM_CONFIG.enablePublicQrSharing,
      maintenanceBannerEnabled:
        doc?.maintenanceBannerEnabled ?? DEFAULT_SYSTEM_CONFIG.maintenanceBannerEnabled,
      maintenanceBannerText:
        doc?.maintenanceBannerText ?? DEFAULT_SYSTEM_CONFIG.maintenanceBannerText,
      tryOnDailyQuota: doc?.tryOnDailyQuota ?? DEFAULT_SYSTEM_CONFIG.tryOnDailyQuota,
      assistantDailyQuota: doc?.assistantDailyQuota ?? DEFAULT_SYSTEM_CONFIG.assistantDailyQuota,
      updatedByEmail: doc?.updatedByEmail ?? null,
      updatedAt: doc?.updatedAt ? new Date(doc.updatedAt).toISOString() : null,
    };

    cachedConfig = { value: dto, expiresAt: now + CACHE_TTL_MS };
    return dto;
  } catch {
    return { ...DEFAULT_SYSTEM_CONFIG };
  }
}

export async function updateSystemConfig(
  patch: SystemConfigPatch,
  actorEmail: string
): Promise<SystemConfigDTO> {
  await connectDB();
  const doc = await SystemConfig.findOneAndUpdate(
    { key: "default" },
    {
      $set: {
        ...patch,
        updatedByEmail: actorEmail.toLowerCase(),
      },
      $setOnInsert: { key: "default" },
    },
    { upsert: true, new: true, runValidators: true }
  ).lean();

  invalidateSystemConfigCache();

  return {
    enableFluxTryOn: doc?.enableFluxTryOn ?? DEFAULT_SYSTEM_CONFIG.enableFluxTryOn,
    enableAssistant: doc?.enableAssistant ?? DEFAULT_SYSTEM_CONFIG.enableAssistant,
    enableCelebrityLookbook:
      doc?.enableCelebrityLookbook ?? DEFAULT_SYSTEM_CONFIG.enableCelebrityLookbook,
    enablePublicQrSharing: doc?.enablePublicQrSharing ?? DEFAULT_SYSTEM_CONFIG.enablePublicQrSharing,
    maintenanceBannerEnabled:
      doc?.maintenanceBannerEnabled ?? DEFAULT_SYSTEM_CONFIG.maintenanceBannerEnabled,
    maintenanceBannerText: doc?.maintenanceBannerText ?? DEFAULT_SYSTEM_CONFIG.maintenanceBannerText,
    tryOnDailyQuota: doc?.tryOnDailyQuota ?? DEFAULT_SYSTEM_CONFIG.tryOnDailyQuota,
    assistantDailyQuota: doc?.assistantDailyQuota ?? DEFAULT_SYSTEM_CONFIG.assistantDailyQuota,
    updatedByEmail: doc?.updatedByEmail ?? actorEmail.toLowerCase(),
    updatedAt: doc?.updatedAt ? new Date(doc.updatedAt).toISOString() : new Date().toISOString(),
  };
}
