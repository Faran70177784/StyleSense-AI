import { z } from "zod";
import { connectDB, isDatabaseConfigured } from "@/lib/db";
import { SystemConfig } from "@/models/SystemConfig";

export type BannerSeverity = "info" | "warning" | "maintenance";

export interface SystemConfigDTO {
  enableFluxTryOn: boolean;
  enableAssistant: boolean;
  enableCelebrityLookbook: boolean;
  enablePublicQrSharing: boolean;
  enableSalonDirectory: boolean;
  allowNewRegistrations: boolean;
  maintenanceBannerEnabled: boolean;
  maintenanceBannerSeverity: BannerSeverity;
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
  enableSalonDirectory: true,
  allowNewRegistrations: true,
  maintenanceBannerEnabled: false,
  maintenanceBannerSeverity: "info",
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
    enableSalonDirectory: z.boolean().optional(),
    allowNewRegistrations: z.boolean().optional(),
    maintenanceBannerEnabled: z.boolean().optional(),
    maintenanceBannerSeverity: z.enum(["info", "warning", "maintenance"]).optional(),
    maintenanceBannerText: z
      .string()
      .trim()
      .max(280, "Banner text must be 280 characters or fewer.")
      .optional(),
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
    resetDefaults: z.boolean().optional(),
  })
  .strict();

export type SystemConfigPatch = z.infer<typeof SystemConfigPatchSchema>;

let cachedConfig: { value: SystemConfigDTO; expiresAt: number } | null = null;
const CACHE_TTL_MS = 20_000;

export function invalidateSystemConfigCache() {
  cachedConfig = null;
}

function docToDto(
  doc: (Partial<Omit<SystemConfigDTO, "updatedAt">> & { updatedAt?: Date | string | null }) | null
): SystemConfigDTO {
  return {
    enableFluxTryOn: doc?.enableFluxTryOn ?? DEFAULT_SYSTEM_CONFIG.enableFluxTryOn,
    enableAssistant: doc?.enableAssistant ?? DEFAULT_SYSTEM_CONFIG.enableAssistant,
    enableCelebrityLookbook:
      doc?.enableCelebrityLookbook ?? DEFAULT_SYSTEM_CONFIG.enableCelebrityLookbook,
    enablePublicQrSharing:
      doc?.enablePublicQrSharing ?? DEFAULT_SYSTEM_CONFIG.enablePublicQrSharing,
    enableSalonDirectory:
      doc?.enableSalonDirectory ?? DEFAULT_SYSTEM_CONFIG.enableSalonDirectory,
    allowNewRegistrations:
      doc?.allowNewRegistrations ?? DEFAULT_SYSTEM_CONFIG.allowNewRegistrations,
    maintenanceBannerEnabled:
      doc?.maintenanceBannerEnabled ?? DEFAULT_SYSTEM_CONFIG.maintenanceBannerEnabled,
    maintenanceBannerSeverity:
      doc?.maintenanceBannerSeverity ?? DEFAULT_SYSTEM_CONFIG.maintenanceBannerSeverity,
    maintenanceBannerText:
      doc?.maintenanceBannerText ?? DEFAULT_SYSTEM_CONFIG.maintenanceBannerText,
    tryOnDailyQuota: doc?.tryOnDailyQuota ?? DEFAULT_SYSTEM_CONFIG.tryOnDailyQuota,
    assistantDailyQuota: doc?.assistantDailyQuota ?? DEFAULT_SYSTEM_CONFIG.assistantDailyQuota,
    updatedByEmail: doc?.updatedByEmail ?? null,
    updatedAt: doc?.updatedAt ? new Date(doc.updatedAt).toISOString() : null,
  };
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

    const dto = docToDto(doc);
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
  const { resetDefaults, ...fields } = patch;
  const setPayload = resetDefaults
    ? {
        enableFluxTryOn: DEFAULT_SYSTEM_CONFIG.enableFluxTryOn,
        enableAssistant: DEFAULT_SYSTEM_CONFIG.enableAssistant,
        enableCelebrityLookbook: DEFAULT_SYSTEM_CONFIG.enableCelebrityLookbook,
        enablePublicQrSharing: DEFAULT_SYSTEM_CONFIG.enablePublicQrSharing,
        enableSalonDirectory: DEFAULT_SYSTEM_CONFIG.enableSalonDirectory,
        allowNewRegistrations: DEFAULT_SYSTEM_CONFIG.allowNewRegistrations,
        maintenanceBannerEnabled: DEFAULT_SYSTEM_CONFIG.maintenanceBannerEnabled,
        maintenanceBannerSeverity: DEFAULT_SYSTEM_CONFIG.maintenanceBannerSeverity,
        maintenanceBannerText: DEFAULT_SYSTEM_CONFIG.maintenanceBannerText,
        tryOnDailyQuota: DEFAULT_SYSTEM_CONFIG.tryOnDailyQuota,
        assistantDailyQuota: DEFAULT_SYSTEM_CONFIG.assistantDailyQuota,
        updatedByEmail: actorEmail.toLowerCase(),
      }
    : {
        ...fields,
        updatedByEmail: actorEmail.toLowerCase(),
      };

  const doc = await SystemConfig.findOneAndUpdate(
    { key: "default" },
    {
      $set: setPayload,
      $setOnInsert: { key: "default" },
    },
    { upsert: true, new: true, runValidators: true }
  ).lean();

  invalidateSystemConfigCache();
  return docToDto(doc);
}
