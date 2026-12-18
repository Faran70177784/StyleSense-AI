"use client";

import { useEffect, useState } from "react";
import { RefreshCw, WifiOff } from "lucide-react";

export function NetworkStatusBanner() {
  const [offline, setOffline] = useState(false);
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    const sync = () => setOffline(typeof navigator !== "undefined" && !navigator.onLine);
    sync();
    window.addEventListener("offline", sync);
    window.addEventListener("online", sync);
    return () => {
      window.removeEventListener("offline", sync);
      window.removeEventListener("online", sync);
    };
  }, []);

  if (!offline) return null;

  async function retryConnection() {
    setRetrying(true);
    try {
      const res = await fetch("/api/health/live", { cache: "no-store" });
      if (res.ok) setOffline(false);
    } catch {
      setOffline(true);
    } finally {
      setRetrying(false);
    }
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="print-hide sticky top-0 z-50 flex flex-wrap items-center justify-center gap-3 border-b border-[#B69A70] bg-[#242521] px-4 py-2 text-xs text-[#F7F5F0]"
    >
      <span className="inline-flex items-center gap-1.5 font-medium">
        <WifiOff className="h-3.5 w-3.5 text-[#B69A70]" aria-hidden="true" />
        You appear to be offline. On-device colour tinting remains usable; cloud saves require reconnection.
      </span>
      <button
        type="button"
        disabled={retrying}
        onClick={retryConnection}
        className="inline-flex items-center gap-1 rounded-full bg-[#B69A70] px-3 py-1 text-[11px] font-semibold text-[#20211F] hover:bg-[#C6AD87]"
      >
        <RefreshCw className={`h-3 w-3 ${retrying ? "animate-spin" : ""}`} aria-hidden="true" />
        {retrying ? "Checking..." : "Retry"}
      </button>
    </div>
  );
}
