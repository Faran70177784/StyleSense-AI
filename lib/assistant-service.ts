import mongoose from "mongoose";
import {
  generateGroundedStylistReply,
  type StylistAssistantContext,
  type StylistAssistantResult,
} from "@/lib/ai";
import { ensureCatalogueSeeded } from "@/lib/catalogue-seed";
import { connectDB } from "@/lib/db";
import { buildBarberExecutionBlueprint, buildFaceEnhancementCoach } from "@/lib/recommender";
import {
  consumeAtomicDailyQuota,
  getDailyQuotaUsage,
  type AtomicQuotaResult,
} from "@/lib/rate-limit";
import { getSystemConfig } from "@/lib/system-config";
import { AssistantMessageSchema } from "@/lib/validators";
import {
  AnalysisSession,
  AssistantThread,
  BarberCard,
  FaceAnalysis,
  HairAnalysis,
  Recommendation,
  Style,
  UserPreference,
} from "@/models";

export interface AssistantResponse {
  status: number;
  body: Record<string, unknown>;
}

export interface AssistantServiceDeps {
  getUser: () => Promise<{ id: string } | null>;
  ensureDb: () => Promise<void>;
  getQuotaUsage: (userId: string) => Promise<{ used: number; limit: number; remaining: number }>;
  consumeQuota: (userId: string) => Promise<AtomicQuotaResult>;
  listThreads: (userId: string) => Promise<Array<Record<string, unknown>>>;
  getThread: (threadId: string, userId: string) => Promise<Record<string, unknown> | null>;
  deleteThread: (threadId: string, userId: string) => Promise<boolean>;
  buildContext: (userId: string, sessionId?: string) => Promise<StylistAssistantContext>;
  generateReply: (input: {
    userMessage: string;
    history: Array<{ role: "user" | "assistant"; content: string }>;
    context: StylistAssistantContext;
  }) => Promise<StylistAssistantResult>;
  appendTurn: (input: {
    userId: string;
    threadId?: string;
    userMessage: string;
    assistantResult: StylistAssistantResult;
  }) => Promise<Record<string, unknown> | null>;
}

function defaultDeps(): AssistantServiceDeps {
  return {
    getUser: async () => {
      const { getCurrentUser } = await import("@/lib/auth");
      const u = await getCurrentUser();
      return u ? { id: u.id } : null;
    },
    ensureDb: async () => {
      await connectDB();
    },
    getQuotaUsage: async (userId) => {
      const cfg = await getSystemConfig();
      return getDailyQuotaUsage(userId, "assistant", cfg.assistantDailyQuota);
    },
    consumeQuota: async (userId) => {
      const cfg = await getSystemConfig();
      return consumeAtomicDailyQuota(userId, "assistant", cfg.assistantDailyQuota);
    },
    listThreads: async (userId) => {
      const threads = await AssistantThread.find({ userId })
        .sort({ updatedAt: -1 })
        .limit(20)
        .lean();
      return threads.map((t) => ({
        ...t,
        _id: t._id.toString(),
        id: t._id.toString(),
        userId: t.userId.toString(),
      }));
    },
    getThread: async (threadId, userId) => {
      if (!mongoose.Types.ObjectId.isValid(threadId)) return null;
      const t = await AssistantThread.findOne({ _id: threadId, userId }).lean();
      if (!t) return null;
      return {
        ...t,
        _id: t._id.toString(),
        id: t._id.toString(),
        userId: t.userId.toString(),
      };
    },
    deleteThread: async (threadId, userId) => {
      if (!mongoose.Types.ObjectId.isValid(threadId)) return false;
      const deleted = await AssistantThread.findOneAndDelete({ _id: threadId, userId });
      return Boolean(deleted);
    },
    buildContext: async (userId, sessionId) => {
      await ensureCatalogueSeeded();

      const sessionQuery =
        sessionId && mongoose.Types.ObjectId.isValid(sessionId)
          ? { _id: sessionId, userId }
          : { userId };

      const [latestSession, prefs, cards, allStyles] = await Promise.all([
        AnalysisSession.findOne(sessionQuery).sort({ createdAt: -1 }).lean(),
        UserPreference.findOne({ userId }).lean(),
        BarberCard.find({ userId }).sort({ createdAt: -1 }).limit(5).select("title hairstyleName").lean(),
        Style.find({}).sort({ category: 1, name: 1 }).lean(),
      ]);

      const targetSessionId = latestSession?._id.toString();
      const [face, hair, recDoc] = targetSessionId
        ? await Promise.all([
            FaceAnalysis.findOne({ sessionId: targetSessionId, userId }).lean(),
            HairAnalysis.findOne({ sessionId: targetSessionId, userId }).lean(),
            Recommendation.findOne({ sessionId: targetSessionId, userId, recommendationType: "hairstyle" })
              .populate("items.styleId")
              .lean(),
          ])
        : [null, null, null];

      const genderFocus: "mens" | "womens" | "all" =
        prefs?.genderFocus ??
        (prefs?.groomingCategory === "women_hair" ? "womens" : "mens");

      const preferredCategories =
        genderFocus === "womens"
          ? ["women_hair", "men_hair", "beard"]
          : genderFocus === "mens"
          ? ["men_hair", "beard", "women_hair"]
          : ["men_hair", "women_hair", "beard"];

      const prioritizedStyles = allStyles.slice().sort((a, b) => {
        const ai = preferredCategories.indexOf(a.category);
        const bi = preferredCategories.indexOf(b.category);
        const rankA = ai === -1 ? 99 : ai;
        const rankB = bi === -1 ? 99 : bi;
        if (rankA !== rankB) return rankA - rankB;
        return a.name.localeCompare(b.name);
      });

      const topRecommendations = (recDoc?.items ?? [])
        .slice()
        .sort((a, b) => a.rank - b.rank)
        .slice(0, 4)
        .map((item) => {
          const s = item.styleId as unknown as { slug?: string; name?: string } | null;
          return {
            slug: s?.slug ?? "",
            name: s?.name ?? "",
            matchScore: item.matchScore,
          };
        })
        .filter((x) => Boolean(x.slug));

      const traits = hair?.userConfirmed ?? hair?.aiEstimates;
      const faceShape =
        latestSession?.confirmedFaceShape ||
        face?.userCorrectedFaceShape ||
        face?.estimatedFaceShape ||
        null;
      const coach = buildFaceEnhancementCoach(faceShape || "oval", face?.ratios);

      return {
        latestSessionId: targetSessionId ?? null,
        faceShape,
        faceConfidencePct: face?.confidencePct ?? null,
        secondaryFaceShape: face?.secondaryFaceShape ?? null,
        secondaryConfidencePct: face?.secondaryConfidencePct ?? null,
        faceRatios: face?.ratios
          ? {
              lengthToWidth: face.ratios.lengthToWidth,
              foreheadToJaw: face.ratios.foreheadToJaw,
              cheekboneToJaw: face.ratios.cheekboneToJaw,
              chinAngleDeg: face.ratios.chinAngleDeg,
            }
          : null,
        faceEnhancementSummary: coach.actionableTips
          .slice(0, 3)
          .map((t) => `${t.area}: ${t.guidance}`)
          .join(" "),
        hairTexture: traits?.hairTexture || "unknown",
        hairLength: traits?.hairLength || "unknown",
        hairDensity: traits?.hairDensity || "unknown",
        maintenanceLevel: prefs?.maintenanceLevel || "medium",
        styleVibe: prefs?.styleVibe || "modern",
        genderFocus,
        topRecommendations: topRecommendations.map((tr) => {
          const matched = prioritizedStyles.find((ps) => ps.slug === tr.slug);
          return {
            ...tr,
            readThisToBarber: matched
              ? buildBarberExecutionBlueprint(
                  { name: matched.name, category: matched.category, barberSpec: matched.barberSpec },
                  { faceShape }
                ).readThisToBarber
              : undefined,
          };
        }),
        savedCardNames: cards.map((c) => c.title || c.hairstyleName),
        catalogueStyles: prioritizedStyles.map((s) => ({
          _id: s._id.toString(),
          slug: s.slug,
          name: s.name,
          category: s.category,
          maintenanceLevel: s.maintenanceLevel,
          suitableFaceShapes: s.suitableFaceShapes,
          suitableTextures: s.suitableTextures,
          barberSpec: s.barberSpec,
        })),
      };
    },
    generateReply: (input) => generateGroundedStylistReply(input),
    appendTurn: async ({ userId, threadId, userMessage, assistantResult }) => {
      const userTurn = {
        role: "user" as const,
        content: userMessage,
        createdAt: new Date(),
      };
      const assistantTurn = {
        role: "assistant" as const,
        content: assistantResult.reply,
        recommendedStyleSlugs: assistantResult.recommendedStyleSlugs,
        actionableSteps: assistantResult.actionableSteps,
        suggestedCardDraft: assistantResult.suggestedCardDraft,
        modelUsed: assistantResult.modelUsed,
        source: assistantResult.source,
        createdAt: new Date(),
      };

      if (threadId) {
        if (!mongoose.Types.ObjectId.isValid(threadId)) return null;
        const updated = await AssistantThread.findOneAndUpdate(
          { _id: threadId, userId },
          {
            $push: { messages: { $each: [userTurn, assistantTurn], $slice: -40 } },
            $set: { modelUsed: assistantResult.modelUsed },
          },
          { new: true }
        ).lean();
        if (!updated) return null;
        return { ...updated, _id: updated._id.toString(), id: updated._id.toString(), userId: updated.userId.toString() };
      }

      const title =
        userMessage.trim().length > 48
          ? `${userMessage.trim().slice(0, 45)}...`
          : userMessage.trim();

      const created = await AssistantThread.create({
        userId,
        title: title || "Style Consultation",
        messages: [userTurn, assistantTurn],
        modelUsed: assistantResult.modelUsed,
      });

      return {
        ...created.toObject(),
        _id: created._id.toString(),
        id: created._id.toString(),
        userId: created.userId.toString(),
      };
    },
  };
}

export async function executeAssistantGet(
  threadId?: string | null,
  customDeps?: Partial<AssistantServiceDeps>
): Promise<AssistantResponse> {
  const deps: AssistantServiceDeps = { ...defaultDeps(), ...customDeps };
  const authUser = await deps.getUser();
  if (!authUser) {
    return { status: 401, body: { error: "Please log in.", code: "UNAUTHORIZED" } };
  }

  await deps.ensureDb();

  if (threadId) {
    const thread = await deps.getThread(threadId, authUser.id);
    if (!thread) {
      return { status: 404, body: { error: "Conversation thread not found.", code: "NOT_FOUND" } };
    }
    const quota = await deps.getQuotaUsage(authUser.id);
    return { status: 200, body: { thread, quota } };
  }

  const [threads, quota, context] = await Promise.all([
    deps.listThreads(authUser.id),
    deps.getQuotaUsage(authUser.id),
    deps.buildContext(authUser.id),
  ]);

  const slugSet = new Set<string>(context.topRecommendations.map((r) => r.slug));
  for (const t of threads) {
    const msgs = Array.isArray((t as { messages?: unknown }).messages)
      ? ((t as { messages: Array<{ recommendedStyleSlugs?: unknown }> }).messages)
      : [];
    for (const m of msgs) {
      if (Array.isArray(m.recommendedStyleSlugs)) {
        for (const s of m.recommendedStyleSlugs) {
          if (typeof s === "string") slugSet.add(s);
        }
      }
    }
  }

  const referencedStyles = context.catalogueStyles
    .filter((s) => slugSet.has(s.slug))
    .map((s) => ({
      ...s,
      barberBlueprint: buildBarberExecutionBlueprint(
        { name: s.name, category: s.category, barberSpec: s.barberSpec },
        { faceShape: context.faceShape }
      ),
    }));

  return {
    status: 200,
    body: {
      threads,
      quota,
      referencedStyles,
      profileSummary: {
        latestSessionId: context.latestSessionId ?? null,
        faceShape: context.faceShape,
        hairTexture: context.hairTexture,
        maintenanceLevel: context.maintenanceLevel,
        genderFocus: context.genderFocus,
        topRecommendations: context.topRecommendations,
      },
    },
  };
}

export async function executeAssistantPost(
  rawBody: unknown,
  customDeps?: Partial<AssistantServiceDeps>
): Promise<AssistantResponse> {
  const deps: AssistantServiceDeps = { ...defaultDeps(), ...customDeps };
  const authUser = await deps.getUser();
  if (!authUser) {
    return { status: 401, body: { error: "Please log in.", code: "UNAUTHORIZED" } };
  }

  const parsed = AssistantMessageSchema.safeParse(rawBody);
  if (!parsed.success) {
    return {
      status: 400,
      body: {
        error: parsed.error.issues[0]?.message ?? "Invalid assistant message.",
        code: "VALIDATION_ERROR",
      },
    };
  }

  const { threadId, sessionId, message } = parsed.data;
  await deps.ensureDb();

  let existingHistory: Array<{ role: "user" | "assistant"; content: string }> = [];
  if (threadId) {
    const ownedThread = await deps.getThread(threadId, authUser.id);
    if (!ownedThread) {
      return { status: 404, body: { error: "Conversation thread not found.", code: "NOT_FOUND" } };
    }
    const rawMsgs = Array.isArray(ownedThread.messages) ? ownedThread.messages : [];
    existingHistory = rawMsgs.map((m) => ({
      role: m.role === "assistant" ? "assistant" : "user",
      content: String(m.content ?? ""),
    }));
  }

  const quota = await deps.consumeQuota(authUser.id);
  if (!quota.allowed) {
    return {
      status: quota.code === "QUOTA_UNAVAILABLE" ? 503 : 429,
      body: {
        error:
          quota.code === "QUOTA_UNAVAILABLE"
            ? "Assistant quota enforcement service is temporarily unavailable."
            : `Daily AI Stylist message limit (${quota.limit}/day) reached. Resets at UTC midnight.`,
        code: quota.code ?? "DAILY_LIMIT_REACHED",
        quota,
      },
    };
  }

  const context = await deps.buildContext(authUser.id, sessionId);
  const replyResult = await deps.generateReply({
    userMessage: message,
    history: existingHistory,
    context,
  });

  const updatedThread = await deps.appendTurn({
    userId: authUser.id,
    threadId,
    userMessage: message,
    assistantResult: replyResult,
  });

  if (!updatedThread) {
    return { status: 404, body: { error: "Conversation thread not found.", code: "NOT_FOUND" } };
  }

  const referencedStyles = context.catalogueStyles
    .filter((s) => replyResult.recommendedStyleSlugs.includes(s.slug))
    .map((s) => ({
      ...s,
      barberBlueprint: buildBarberExecutionBlueprint(
        { name: s.name, category: s.category, barberSpec: s.barberSpec },
        { faceShape: context.faceShape }
      ),
    }));

  return {
    status: 201,
    body: {
      thread: updatedThread,
      latestReply: replyResult,
      referencedStyles,
      latestSessionId: context.latestSessionId ?? null,
      quota: {
        used: quota.used,
        limit: quota.limit,
        remaining: quota.remaining,
      },
    },
  };
}

export async function executeAssistantDelete(
  threadId: string | null,
  customDeps?: Partial<AssistantServiceDeps>
): Promise<AssistantResponse> {
  const deps: AssistantServiceDeps = { ...defaultDeps(), ...customDeps };
  const authUser = await deps.getUser();
  if (!authUser) {
    return { status: 401, body: { error: "Please log in.", code: "UNAUTHORIZED" } };
  }
  if (!threadId) {
    return { status: 400, body: { error: "threadId is required.", code: "VALIDATION_ERROR" } };
  }
  await deps.ensureDb();
  const deleted = await deps.deleteThread(threadId, authUser.id);
  if (!deleted) {
    return { status: 404, body: { error: "Conversation thread not found.", code: "NOT_FOUND" } };
  }
  return { status: 200, body: { deleted: true } };
}

/**
 * HTTP request wrapper ensuring authentication is strictly checked BEFORE `req.json()`
 * so empty or malformed unauthenticated POST requests always return 401 instead of 500.
 */
export async function handleAssistantPostRequest(
  req: { json: () => Promise<unknown> },
  customDeps?: Partial<AssistantServiceDeps>
): Promise<AssistantResponse> {
  const deps: AssistantServiceDeps = { ...defaultDeps(), ...customDeps };
  const authUser = await deps.getUser();
  if (!authUser) {
    return { status: 401, body: { error: "Please log in.", code: "UNAUTHORIZED" } };
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return {
      status: 400,
      body: { error: "Invalid JSON request body.", code: "VALIDATION_ERROR" },
    };
  }

  return executeAssistantPost(body, {
    ...customDeps,
    getUser: async () => ({ id: authUser.id }),
  });
}
