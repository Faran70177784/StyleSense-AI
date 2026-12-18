"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarCheck2,
  CheckCircle2,
  Circle,
  Loader2,
  MessageSquareText,
  Plus,
  Scissors,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { RoutineView } from "@/lib/routine-service";
import { formatDate } from "@/lib/utils";

export default function RoutineTrackerPage() {
  const [routine, setRoutine] = useState<RoutineView | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [newStepTitle, setNewStepTitle] = useState("");
  const [newStepFreq, setNewStepFreq] = useState<"daily" | "weekly">("daily");
  const [newStepProduct, setNewStepProduct] = useState("");
  const [newProduct, setNewProduct] = useState("");
  const [cutDateInput, setCutDateInput] = useState("");
  const [trimWeeksInput, setTrimWeeksInput] = useState(4);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/routine");
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Unable to load routine.");
        setRoutine(json.routine);
        if (json.routine?.trim?.lastHaircutDate) {
          setCutDateInput(json.routine.trim.lastHaircutDate.slice(0, 10));
        }
        if (json.routine?.trim?.trimIntervalWeeks) {
          setTrimWeeksInput(json.routine.trim.trimIntervalWeeks);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load routine.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function mutate(payload: Record<string, unknown>, successMsg?: string) {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/routine", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Update failed.");
      setRoutine(json.routine);
      if (json.routine?.trim?.lastHaircutDate) {
        setCutDateInput(json.routine.trim.lastHaircutDate.slice(0, 10));
      }
      if (successMsg) setNotice(successMsg);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center gap-2 text-sm text-[#5F5E57]">
        <Loader2 className="h-5 w-5 animate-spin text-[#737A66]" aria-hidden="true" />
        Loading daily grooming routine...
      </div>
    );
  }

  const steps = routine?.steps ?? [];
  const completedCount = steps.filter((s) => s.completedToday).length;
  const trim = routine?.trim;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5F5E57]">
            Daily Care &amp; Haircut Cadence
          </p>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[#20211F]">
            Daily Grooming Routine &amp; Cut Tracker
          </h1>
          <p className="mt-1 text-sm text-[#5F5E57]">
            Track morning and weekly grooming steps, active styling products, and your next barber trim date.
          </p>
        </div>

        <Link
          href="/assistant"
          className="inline-flex items-center gap-2 rounded-full border border-[#B69A70] bg-[#B69A70]/15 px-4 py-2 text-xs font-semibold text-[#20211F] hover:bg-[#B69A70]/25"
        >
          <MessageSquareText className="h-3.5 w-3.5 text-[#565C4B]" aria-hidden="true" />
          Ask AI Stylist to Build Steps
        </Link>
      </div>

      {notice && (
        <p role="status" className="rounded-xl border border-[#737A66]/35 bg-[#737A66]/10 px-4 py-2.5 text-xs font-medium text-[#20211F]">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700">
          {error}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Steps Checklist */}
        <section className="space-y-4 rounded-2xl border border-[#E7E3DA] bg-white p-6 shadow-xs lg:col-span-7">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarCheck2 className="h-4 w-4 text-[#565C4B]" aria-hidden="true" />
              <h2 className="text-base font-semibold text-[#20211F]">
                Today&apos;s Check-In ({completedCount}/{steps.length})
              </h2>
            </div>
            {steps.length > 0 && (
              <span className="rounded-full bg-[#F7F5F0] px-2.5 py-0.5 text-[11px] font-semibold text-[#565C4B]">
                {Math.round((completedCount / steps.length) * 100)}% Done
              </span>
            )}
          </div>

          {steps.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E7E3DA] bg-[#FCFBF8] p-6 text-center text-xs text-[#5F5E57]">
              No routine steps added yet. Add a custom step below or seed a tailored 5-minute routine from the AI Stylist.
            </div>
          ) : (
            <ul className="divide-y divide-[#E7E3DA]/70">
              {steps.map((step) => (
                <li key={step.stepId} className="flex items-center justify-between gap-3 py-3">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      mutate({
                        action: "toggle_step",
                        stepId: step.stepId,
                        completedToday: !step.completedToday,
                      })
                    }
                    className="flex min-w-0 flex-1 items-start gap-3 text-left"
                  >
                    {step.completedToday ? (
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#3E6B52]" aria-hidden="true" />
                    ) : (
                      <Circle className="mt-0.5 h-5 w-5 shrink-0 text-[#5F5E57]" aria-hidden="true" />
                    )}
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-medium ${
                          step.completedToday ? "text-[#5F5E57] line-through" : "text-[#20211F]"
                        }`}
                      >
                        {step.title}
                      </p>
                      <p className="text-[11px] capitalize text-[#5F5E57]">
                        {step.frequency}
                        {step.productUsed ? ` · Product: ${step.productUsed}` : ""}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => mutate({ action: "delete_step", stepId: step.stepId })}
                    aria-label={`Remove ${step.title}`}
                    className="rounded-lg p-1.5 text-[#5F5E57] hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          {/* Add Step Form */}
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!newStepTitle.trim()) return;
              await mutate(
                {
                  action: "add_step",
                  title: newStepTitle.trim(),
                  frequency: newStepFreq,
                  productUsed: newStepProduct.trim() || undefined,
                },
                "Routine step added."
              );
              setNewStepTitle("");
              setNewStepProduct("");
            }}
            className="space-y-3 border-t border-[#E7E3DA] pt-4"
          >
            <p className="text-xs font-semibold text-[#20211F]">Add Custom Step</p>
            <div className="grid gap-2 sm:grid-cols-12">
              <input
                type="text"
                required
                minLength={2}
                maxLength={140}
                value={newStepTitle}
                onChange={(e) => setNewStepTitle(e.target.value)}
                placeholder="e.g. Apply sea-salt spray & blow-dry forward"
                className="rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-xs text-[#20211F] sm:col-span-6"
              />
              <select
                value={newStepFreq}
                onChange={(e) => setNewStepFreq(e.target.value as "daily" | "weekly")}
                className="rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-2.5 py-2 text-xs text-[#20211F] sm:col-span-3"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
              </select>
              <input
                type="text"
                maxLength={80}
                value={newStepProduct}
                onChange={(e) => setNewStepProduct(e.target.value)}
                placeholder="Product (optional)"
                className="rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-xs text-[#20211F] sm:col-span-3"
              />
            </div>
            <button
              type="submit"
              disabled={saving || !newStepTitle.trim()}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#242521] px-4 py-2 text-xs font-semibold text-[#F7F5F0] hover:bg-[#2F312B] disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5 text-[#B69A70]" aria-hidden="true" />
              Add Step
            </button>
          </form>
        </section>

        {/* Right Column: Trim Countdown + Products Shelf */}
        <div className="space-y-6 lg:col-span-5">
          {/* Next Trim Countdown */}
          <section className="space-y-4 rounded-2xl border border-[#E7E3DA] bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Scissors className="h-4 w-4 text-[#565C4B]" aria-hidden="true" />
                <h2 className="text-base font-semibold text-[#20211F]">Next Trim Countdown</h2>
              </div>
              {trim?.trimStatus && trim.trimStatus !== "unset" && (
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                    trim.trimStatus === "overdue"
                      ? "bg-red-100 text-red-800"
                      : trim.trimStatus === "due_soon"
                      ? "bg-[#B69A70]/25 text-[#20211F]"
                      : "bg-[#3E6B52]/15 text-[#20211F]"
                  }`}
                >
                  {trim.trimStatus === "overdue"
                    ? "Overdue"
                    : trim.trimStatus === "due_soon"
                    ? "Due Soon"
                    : "On Track"}
                </span>
              )}
            </div>

            {trim?.nextTrimDate ? (
              <div className="rounded-2xl bg-[#242521] p-4 text-[#F7F5F0]">
                <p className="text-[11px] uppercase tracking-wider text-[#B69A70]">
                  Scheduled Trim Target
                </p>
                <p className="font-display mt-1 text-3xl font-semibold text-white">
                  {trim.daysUntilNextTrim !== null && trim.daysUntilNextTrim >= 0
                    ? `${trim.daysUntilNextTrim} day${trim.daysUntilNextTrim === 1 ? "" : "s"} left`
                    : `${Math.abs(trim.daysUntilNextTrim ?? 0)} day(s) overdue`}
                </p>
                <p className="mt-1 text-xs text-[#F7F5F0]/80">
                  Target: {formatDate(trim.nextTrimDate)} · Last cut:{" "}
                  {trim.daysSinceLastCut} day(s) ago
                </p>
              </div>
            ) : (
              <p className="text-xs text-[#5F5E57]">
                Log your most recent haircut or trim date below to calculate your next appointment window.
              </p>
            )}

            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-[11px] font-semibold text-[#20211F]">
                  Last Haircut Date
                  <input
                    type="date"
                    value={cutDateInput}
                    onChange={(e) => setCutDateInput(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-xs text-[#20211F]"
                  />
                </label>
                <label className="block text-[11px] font-semibold text-[#20211F]">
                  Trim Interval (Weeks)
                  <input
                    type="number"
                    min={1}
                    max={24}
                    value={trimWeeksInput}
                    onChange={(e) => setTrimWeeksInput(Number(e.target.value) || 4)}
                    className="mt-1 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-xs text-[#20211F]"
                  />
                </label>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    mutate(
                      {
                        action: "log_haircut",
                        lastHaircutDate: cutDateInput || new Date().toISOString(),
                        trimIntervalWeeks: trimWeeksInput,
                      },
                      "Trim schedule updated."
                    )
                  }
                  className="flex-1 rounded-full bg-[#242521] px-4 py-2 text-xs font-semibold text-[#F7F5F0] hover:bg-[#2F312B]"
                >
                  Save Schedule
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    mutate(
                      {
                        action: "log_haircut",
                        lastHaircutDate: new Date().toISOString(),
                        trimIntervalWeeks: trimWeeksInput,
                      },
                      "Logged today's haircut!"
                    )
                  }
                  className="rounded-full border border-[#B69A70] bg-[#B69A70]/15 px-4 py-2 text-xs font-semibold text-[#20211F] hover:bg-[#B69A70]/25"
                >
                  Log Haircut Today
                </button>
              </div>
            </div>
          </section>

          {/* Products Shelf */}
          <section className="space-y-4 rounded-2xl border border-[#E7E3DA] bg-white p-6 shadow-xs">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#565C4B]" aria-hidden="true" />
              <h2 className="text-base font-semibold text-[#20211F]">Active Product Shelf</h2>
            </div>

            {(routine?.products ?? []).length === 0 ? (
              <p className="text-xs text-[#5F5E57]">No hair or beard products listed yet.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {(routine?.products ?? []).map((p) => (
                  <span
                    key={p}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-1 text-xs font-medium text-[#20211F]"
                  >
                    {p}
                    <button
                      type="button"
                      disabled={saving}
                      aria-label={`Remove product ${p}`}
                      onClick={() =>
                        mutate({
                          action: "set_products",
                          products: (routine?.products ?? []).filter((item) => item !== p),
                        })
                      }
                      className="text-[#5F5E57] hover:text-red-600"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newProduct.trim()) return;
                await mutate(
                  {
                    action: "set_products",
                    products: [...(routine?.products ?? []), newProduct.trim()],
                  },
                  "Product shelf updated."
                );
                setNewProduct("");
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                maxLength={80}
                value={newProduct}
                onChange={(e) => setNewProduct(e.target.value)}
                placeholder="e.g. Matte Styling Clay"
                className="flex-1 rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-xs text-[#20211F]"
              />
              <button
                type="submit"
                disabled={saving || !newProduct.trim()}
                className="rounded-xl bg-[#242521] px-4 py-2 text-xs font-semibold text-[#F7F5F0] hover:bg-[#2F312B] disabled:opacity-50"
              >
                Add
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
