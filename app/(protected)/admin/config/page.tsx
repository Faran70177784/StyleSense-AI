"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Info, Loader2, RotateCcw, Save, Sliders, Wrench } from "lucide-react";
import type { BannerSeverity, SystemConfigDTO } from "@/lib/system-config";

export default function AdminConfigPage() {
  const [config, setConfig] = useState<SystemConfigDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/admin/config", { cache: "no-store" })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Unable to load system config.");
        return json.config as SystemConfigDTO;
      })
      .then((cfg) => {
        if (active) setConfig(cfg);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load config.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!config) return;
    setSaving(true);
    setNotice("");
    setError("");
    try {
      const res = await fetch("/api/admin/config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enableFluxTryOn: config.enableFluxTryOn,
          enableAssistant: config.enableAssistant,
          enableCelebrityLookbook: config.enableCelebrityLookbook,
          enablePublicQrSharing: config.enablePublicQrSharing,
          allowNewRegistrations: config.allowNewRegistrations,
          maintenanceBannerEnabled: config.maintenanceBannerEnabled,
          maintenanceBannerSeverity: config.maintenanceBannerSeverity,
          maintenanceBannerText: config.maintenanceBannerText,
          tryOnDailyQuota: Number(config.tryOnDailyQuota),
          assistantDailyQuota: Number(config.assistantDailyQuota),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Unable to save configuration.");
      setConfig(json.config);
      setNotice("System configuration updated and recorded in Admin Audit Log.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  }

  async function handleResetDefaults() {
    setSaving(true);
    setNotice("");
    setError("");
    try {
      const res = await fetch("/api/admin/config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resetDefaults: true }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Reset failed.");
      setConfig(json.config);
      setConfirmReset(false);
      setNotice("Reset SystemConfig to safe defaults and recorded in Admin Audit Log.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reset failed.");
    } finally {
      setSaving(false);
    }
  }

  if (loading || !config) {
    return (
      <div className="flex min-h-[35vh] items-center justify-center gap-2 text-sm text-[#5F5E57]">
        <Loader2 className="h-5 w-5 animate-spin text-[#565C4B]" aria-hidden="true" />
        Loading system configuration...
      </div>
    );
  }

  const toggles: Array<{
    key: keyof Pick<
      SystemConfigDTO,
      | "enableFluxTryOn"
      | "enableAssistant"
      | "enableCelebrityLookbook"
      | "enablePublicQrSharing"
      | "enableSalonDirectory"
      | "allowNewRegistrations"
      | "maintenanceBannerEnabled"
    >;
    label: string;
    desc: string;
  }> = [
    {
      key: "enableFluxTryOn",
      label: "Cloudflare FLUX.2 Klein 4B Try-On",
      desc: "Enable live generative hairstyle & multi-reference celebrity try-on.",
    },
    {
      key: "enableAssistant",
      label: "AI Stylist Assistant",
      desc: "Allow authenticated users to consult the grounded multi-turn AI Stylist.",
    },
    {
      key: "enableCelebrityLookbook",
      label: "Celebrity Lookbook Studio",
      desc: "Enable the 20-celebrity Face-Match Studio and lookbook matching.",
    },
    {
      key: "enablePublicQrSharing",
      label: "Public Zero-PII QR Barber Cards",
      desc: "Allow users to generate public revocable /card/[shareToken] QR links.",
    },
    {
      key: "enableSalonDirectory",
      label: "Pakistan Online Salon Directory",
      desc: "Enable the /salons directory and direct Barber Blueprint booking bridge.",
    },
    {
      key: "allowNewRegistrations",
      label: "Allow New Account Registrations",
      desc: "When disabled, POST /api/auth/register returns 403 REGISTRATIONS_DISABLED.",
    },
    {
      key: "maintenanceBannerEnabled",
      label: "Global Maintenance / Announcement Banner",
      desc: "Display a non-blocking announcement banner at the top of the app.",
    },
  ];

  const previewClass =
    config.maintenanceBannerSeverity === "warning"
      ? "border-amber-500/50 bg-amber-950 text-amber-100"
      : config.maintenanceBannerSeverity === "maintenance"
      ? "border-red-500/45 bg-red-950 text-red-100"
      : "border-[#B69A70]/50 bg-[#242521] text-[#F7F5F0]";

  const PreviewIcon =
    config.maintenanceBannerSeverity === "warning"
      ? AlertTriangle
      : config.maintenanceBannerSeverity === "maintenance"
      ? Wrench
      : Info;

  return (
    <form
      onSubmit={handleSave}
      className="space-y-6 rounded-3xl border border-[#E7E3DA] bg-white p-6 shadow-xs sm:p-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sliders className="h-5 w-5 text-[#565C4B]" aria-hidden="true" />
          <h2 className="font-display text-2xl font-semibold text-[#20211F]">
            Live System Configuration &amp; Feature Flags
          </h2>
        </div>
        {config.updatedByEmail && (
          <span className="text-xs text-[#5F5E57]">
            Last updated by <strong className="text-[#20211F]">{config.updatedByEmail}</strong>
          </span>
        )}
      </div>

      {/* Feature Flags */}
      <div className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5F5E57]">
          Feature Toggles
        </h3>
        <div className="grid gap-3 md:grid-cols-2">
          {toggles.map((item) => (
            <label
              key={item.key}
              className="flex cursor-pointer items-start justify-between gap-3 rounded-2xl border border-[#E7E3DA] bg-[#FCFBF8] p-4"
            >
              <div>
                <p className="text-sm font-semibold text-[#20211F]">{item.label}</p>
                <p className="mt-0.5 text-xs text-[#5F5E57]">{item.desc}</p>
              </div>
              <input
                type="checkbox"
                checked={config[item.key]}
                onChange={(e) =>
                  setConfig((prev) => (prev ? { ...prev, [item.key]: e.target.checked } : prev))
                }
                data-config-toggle={item.key}
                className="mt-1 h-4 w-4 shrink-0 rounded accent-[#242521]"
              />
            </label>
          ))}
        </div>
      </div>

      {/* Maintenance Banner Severity + Text + Live Preview */}
      <div className="space-y-3 border-t border-[#E7E3DA] pt-5">
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="maintenanceBannerSeverity"
              className="block text-xs font-semibold text-[#20211F]"
            >
              Banner Severity
            </label>
            <select
              id="maintenanceBannerSeverity"
              value={config.maintenanceBannerSeverity}
              onChange={(e) =>
                setConfig((prev) =>
                  prev
                    ? { ...prev, maintenanceBannerSeverity: e.target.value as BannerSeverity }
                    : prev
                )
              }
              className="mt-1.5 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2.5 text-sm text-[#20211F]"
            >
              <option value="info">Info (Editorial Gold)</option>
              <option value="warning">Warning (Amber)</option>
              <option value="maintenance">Maintenance (Alert)</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="maintenanceBannerText" className="block text-xs font-semibold text-[#20211F]">
              Maintenance / Announcement Banner Text (max 280 chars)
            </label>
            <input
              id="maintenanceBannerText"
              type="text"
              maxLength={280}
              value={config.maintenanceBannerText}
              onChange={(e) =>
                setConfig((prev) => (prev ? { ...prev, maintenanceBannerText: e.target.value } : prev))
              }
              placeholder="e.g., Scheduled maintenance tonight at 02:00 UTC — all saved Barber Cards remain accessible."
              className="mt-1.5 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3.5 py-2.5 text-sm text-[#20211F]"
            />
          </div>
        </div>

        {/* Live Banner Preview */}
        <div className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs ${previewClass}`}>
          <PreviewIcon className="h-3.5 w-3.5 shrink-0 text-[#D7BE96]" aria-hidden="true" />
          <span className="font-medium">
            {config.maintenanceBannerText || "Live banner preview — enter announcement text above."}
          </span>
        </div>
      </div>

      {/* Dynamic Daily Quotas */}
      <div className="space-y-3 border-t border-[#E7E3DA] pt-5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5F5E57]">
          Dynamic Daily Quotas (Enforced Server-Side via MongoDB RateLimit)
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="tryOnDailyQuota" className="block text-xs font-semibold text-[#20211F]">
              FLUX.2 Try-On Daily Quota (1–50 per user)
            </label>
            <input
              id="tryOnDailyQuota"
              type="number"
              min={1}
              max={50}
              value={config.tryOnDailyQuota}
              onChange={(e) =>
                setConfig((prev) =>
                  prev ? { ...prev, tryOnDailyQuota: Number(e.target.value) } : prev
                )
              }
              className="mt-1.5 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3.5 py-2.5 text-sm text-[#20211F]"
            />
          </div>
          <div>
            <label
              htmlFor="assistantDailyQuota"
              className="block text-xs font-semibold text-[#20211F]"
            >
              AI Stylist Daily Message Quota (5–200 per user)
            </label>
            <input
              id="assistantDailyQuota"
              type="number"
              min={5}
              max={200}
              value={config.assistantDailyQuota}
              onChange={(e) =>
                setConfig((prev) =>
                  prev ? { ...prev, assistantDailyQuota: Number(e.target.value) } : prev
                )
              }
              className="mt-1.5 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3.5 py-2.5 text-sm text-[#20211F]"
            />
          </div>
        </div>
      </div>

      {notice && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          {notice}
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-medium text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200"
        >
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E7E3DA] pt-4">
        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E3DA] bg-[#FCFBF8] px-4 py-2 text-xs font-semibold text-[#20211F] hover:border-[#B69A70]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset to Safe Defaults
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={handleResetDefaults}
              className="rounded-full bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
            >
              Confirm Reset Defaults
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="rounded-full border border-[#E7E3DA] px-3 py-2 text-xs font-semibold text-[#20211F]"
            >
              Cancel
            </button>
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-full bg-[#242521] px-6 py-2.5 text-sm font-semibold text-[#F7F5F0] transition hover:bg-[#2F312B] disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="h-4 w-4" aria-hidden="true" />
          )}
          {saving ? "Saving Configuration..." : "Save System Configuration"}
        </button>
      </div>
    </form>
  );
}
