"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Info, Wrench, X } from "lucide-react";

type BannerSeverity = "info" | "warning" | "maintenance";

export function MaintenanceBanner() {
  const [banner, setBanner] = useState<{
    enabled: boolean;
    severity: BannerSeverity;
    text: string;
  } | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/system/banner", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data?.maintenanceBannerEnabled && data?.maintenanceBannerText) {
          setBanner({
            enabled: true,
            severity:
              data.maintenanceBannerSeverity === "warning" ||
              data.maintenanceBannerSeverity === "maintenance"
                ? data.maintenanceBannerSeverity
                : "info",
            text: String(data.maintenanceBannerText),
          });
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (!banner?.enabled || !banner.text || dismissed) return null;

  const styles =
    banner.severity === "warning"
      ? "border-amber-500/50 bg-amber-950 text-amber-100"
      : banner.severity === "maintenance"
      ? "border-red-500/45 bg-red-950 text-red-100"
      : "border-[#B69A70]/50 bg-[#242521] text-[#F7F5F0] dark:border-[#D7BE96]/40 dark:bg-[#2A2C27]";

  const Icon =
    banner.severity === "warning"
      ? AlertTriangle
      : banner.severity === "maintenance"
      ? Wrench
      : Info;

  return (
    <div role="status" className={`print-hide border-b px-4 py-2 text-xs ${styles}`}>
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Icon className="h-3.5 w-3.5 shrink-0 text-[#D7BE96]" aria-hidden="true" />
          <span className="font-medium">{banner.text}</span>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss announcement"
          className="rounded p-1 text-white/75 hover:bg-white/10 hover:text-white"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
