import crypto from "node:crypto";
import { connectDB } from "@/lib/db";
import { todayDateKey } from "@/lib/utils";
import { RoutineActionSchema } from "@/lib/validators";
import { RoutineLog, type IRoutineStep } from "@/models/RoutineLog";

export interface TrimMetrics {
  lastHaircutDate: string | null;
  trimIntervalWeeks: number;
  daysSinceLastCut: number | null;
  nextTrimDate: string | null;
  daysUntilNextTrim: number | null;
  trimStatus: "on_track" | "due_soon" | "overdue" | "unset";
}

export interface RoutineView {
  steps: IRoutineStep[];
  products: string[];
  lastCheckInDateKey: string;
  trim: TrimMetrics;
}

export function computeTrimMetrics(
  lastHaircutDate?: Date | string | null,
  trimIntervalWeeks = 4,
  now = new Date()
): TrimMetrics {
  const safeWeeks = Math.min(24, Math.max(1, Math.round(trimIntervalWeeks || 4)));
  if (!lastHaircutDate) {
    return {
      lastHaircutDate: null,
      trimIntervalWeeks: safeWeeks,
      daysSinceLastCut: null,
      nextTrimDate: null,
      daysUntilNextTrim: null,
      trimStatus: "unset",
    };
  }
  const cutDate = new Date(lastHaircutDate);
  if (Number.isNaN(cutDate.getTime())) {
    return {
      lastHaircutDate: null,
      trimIntervalWeeks: safeWeeks,
      daysSinceLastCut: null,
      nextTrimDate: null,
      daysUntilNextTrim: null,
      trimStatus: "unset",
    };
  }

  const msPerDay = 24 * 60 * 60 * 1000;
  const daysSince = Math.max(0, Math.floor((now.getTime() - cutDate.getTime()) / msPerDay));
  const nextDate = new Date(cutDate.getTime() + safeWeeks * 7 * msPerDay);
  const daysUntil = Math.ceil((nextDate.getTime() - now.getTime()) / msPerDay);
  const trimStatus: TrimMetrics["trimStatus"] =
    daysUntil < 0 ? "overdue" : daysUntil <= 5 ? "due_soon" : "on_track";

  return {
    lastHaircutDate: cutDate.toISOString(),
    trimIntervalWeeks: safeWeeks,
    daysSinceLastCut: daysSince,
    nextTrimDate: nextDate.toISOString(),
    daysUntilNextTrim: daysUntil,
    trimStatus,
  };
}

export interface RoutineRecordLike {
  steps: IRoutineStep[];
  products: string[];
  lastHaircutDate?: Date | null;
  trimIntervalWeeks: number;
  lastCheckInDateKey?: string;
}

export interface RoutineServiceDeps {
  getUser: () => Promise<{ id: string } | null>;
  ensureDb: () => Promise<void>;
  getOrCreateRoutine: (userId: string) => Promise<RoutineRecordLike>;
  saveRoutine: (userId: string, next: RoutineRecordLike) => Promise<RoutineRecordLike>;
  todayKey: () => string;
}

function defaultDeps(): RoutineServiceDeps {
  return {
    getUser: async () => {
      const { getCurrentUser } = await import("@/lib/auth");
      const u = await getCurrentUser();
      return u ? { id: u.id } : null;
    },
    ensureDb: async () => {
      await connectDB();
    },
    getOrCreateRoutine: async (userId) => {
      const doc = await RoutineLog.findOneAndUpdate(
        { userId },
        {
          $setOnInsert: {
            userId,
            steps: [],
            products: [],
            trimIntervalWeeks: 4,
            lastCheckInDateKey: todayDateKey(),
          },
        },
        { upsert: true, new: true }
      ).lean();
      return {
        steps: doc.steps ?? [],
        products: doc.products ?? [],
        lastHaircutDate: doc.lastHaircutDate ?? null,
        trimIntervalWeeks: doc.trimIntervalWeeks ?? 4,
        lastCheckInDateKey: doc.lastCheckInDateKey ?? todayDateKey(),
      };
    },
    saveRoutine: async (userId, next) => {
      const updated = await RoutineLog.findOneAndUpdate(
        { userId },
        {
          $set: {
            steps: next.steps,
            products: next.products,
            lastHaircutDate: next.lastHaircutDate ?? undefined,
            trimIntervalWeeks: next.trimIntervalWeeks,
            lastCheckInDateKey: next.lastCheckInDateKey,
          },
        },
        { upsert: true, new: true }
      ).lean();
      return {
        steps: updated.steps ?? [],
        products: updated.products ?? [],
        lastHaircutDate: updated.lastHaircutDate ?? null,
        trimIntervalWeeks: updated.trimIntervalWeeks ?? 4,
        lastCheckInDateKey: updated.lastCheckInDateKey ?? todayDateKey(),
      };
    },
    todayKey: todayDateKey,
  };
}

function normalizeForToday(record: RoutineRecordLike, today: string): {
  normalized: RoutineRecordLike;
  rolledOver: boolean;
} {
  if (record.lastCheckInDateKey === today) {
    return { normalized: record, rolledOver: false };
  }
  return {
    normalized: {
      ...record,
      lastCheckInDateKey: today,
      steps: record.steps.map((s) => ({ ...s, completedToday: false })),
    },
    rolledOver: true,
  };
}

function serializeView(record: RoutineRecordLike, today: string): RoutineView {
  return {
    steps: record.steps,
    products: record.products,
    lastCheckInDateKey: record.lastCheckInDateKey || today,
    trim: computeTrimMetrics(record.lastHaircutDate, record.trimIntervalWeeks),
  };
}

export async function executeRoutineGet(customDeps?: Partial<RoutineServiceDeps>) {
  const deps = { ...defaultDeps(), ...customDeps };
  const authUser = await deps.getUser();
  if (!authUser) {
    return { status: 401, body: { error: "Please log in.", code: "UNAUTHORIZED" } };
  }

  await deps.ensureDb();
  const today = deps.todayKey();
  const raw = await deps.getOrCreateRoutine(authUser.id);
  const { normalized, rolledOver } = normalizeForToday(raw, today);
  const current = rolledOver ? await deps.saveRoutine(authUser.id, normalized) : normalized;

  return { status: 200, body: { routine: serializeView(current, today) } };
}

export async function executeRoutineMutation(
  rawBody: unknown,
  customDeps?: Partial<RoutineServiceDeps>
) {
  const deps = { ...defaultDeps(), ...customDeps };
  const authUser = await deps.getUser();
  if (!authUser) {
    return { status: 401, body: { error: "Please log in.", code: "UNAUTHORIZED" } };
  }

  const parsed = RoutineActionSchema.safeParse(rawBody);
  if (!parsed.success) {
    return {
      status: 400,
      body: {
        error: parsed.error.issues[0]?.message ?? "Invalid routine update.",
        code: "VALIDATION_ERROR",
      },
    };
  }

  await deps.ensureDb();
  const today = deps.todayKey();
  const raw = await deps.getOrCreateRoutine(authUser.id);
  const { normalized } = normalizeForToday(raw, today);

  const action = parsed.data;
  const next: RoutineRecordLike = {
    ...normalized,
    steps: [...normalized.steps],
    products: [...normalized.products],
  };

  if (action.action === "add_step") {
    if (next.steps.length >= 25) {
      return {
        status: 400,
        body: { error: "Maximum of 25 routine steps reached.", code: "LIMIT_REACHED" },
      };
    }
    next.steps.push({
      stepId: crypto.randomUUID(),
      title: action.title,
      frequency: action.frequency,
      productUsed: action.productUsed || undefined,
      completedToday: false,
    });
  } else if (action.action === "seed_routine") {
    const existingTitles = new Set(next.steps.map((s) => s.title.toLowerCase()));
    for (const s of action.steps) {
      if (next.steps.length >= 25) break;
      if (!existingTitles.has(s.title.toLowerCase())) {
        next.steps.push({
          stepId: crypto.randomUUID(),
          title: s.title,
          frequency: s.frequency,
          productUsed: s.productUsed || undefined,
          completedToday: false,
        });
        existingTitles.add(s.title.toLowerCase());
      }
    }
  } else if (action.action === "toggle_step") {
    const idx = next.steps.findIndex((s) => s.stepId === action.stepId);
    if (idx === -1) {
      return { status: 404, body: { error: "Routine step not found.", code: "NOT_FOUND" } };
    }
    next.steps[idx] = { ...next.steps[idx], completedToday: action.completedToday };
  } else if (action.action === "update_step") {
    const idx = next.steps.findIndex((s) => s.stepId === action.stepId);
    if (idx === -1) {
      return { status: 404, body: { error: "Routine step not found.", code: "NOT_FOUND" } };
    }
    next.steps[idx] = {
      ...next.steps[idx],
      title: action.title,
      frequency: action.frequency,
      productUsed: action.productUsed || undefined,
    };
  } else if (action.action === "delete_step") {
    const before = next.steps.length;
    next.steps = next.steps.filter((s) => s.stepId !== action.stepId);
    if (next.steps.length === before) {
      return { status: 404, body: { error: "Routine step not found.", code: "NOT_FOUND" } };
    }
  } else if (action.action === "set_products") {
    next.products = Array.from(new Set(action.products));
  } else if (action.action === "log_haircut") {
    if (action.lastHaircutDate !== undefined) {
      const d = action.lastHaircutDate ? new Date(action.lastHaircutDate) : new Date();
      if (Number.isNaN(d.getTime())) {
        return {
          status: 400,
          body: { error: "Invalid lastHaircutDate.", code: "VALIDATION_ERROR" },
        };
      }
      next.lastHaircutDate = d;
    } else if (!next.lastHaircutDate) {
      next.lastHaircutDate = new Date();
    }
    if (action.trimIntervalWeeks !== undefined) {
      next.trimIntervalWeeks = action.trimIntervalWeeks;
    }
  }

  const saved = await deps.saveRoutine(authUser.id, next);
  return { status: 200, body: { routine: serializeView(saved, today) } };
}
