"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, X } from "lucide-react";

export function MaintenanceBanner() {
  const [banner, setBanner] = useState<{ enabled: boolean; text: string } | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/system/banner", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data?.maintenanceBannerEnabled && data?.maintenanceBannerText) {
          setBanner({
            enabled: true,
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

  return (
    <div
      role="status"
      className="print-hide border-b border-[#B69A70]/50 bg-[#242521] px-4 py-2 text-xs text-[#F7F5F0] dark:border-[#D7BE96]/40 dark:bg-[#2A2C27]"
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#D7BE96]" aria-hidden="true" />
          <span className="font-medium">{banner.text}</span>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss announcement"
          className="rounded p-1 text-[#C9C5BC] hover:bg-white/10 hover:text-white"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
