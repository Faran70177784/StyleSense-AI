"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  FileClock,
  HeartPulse,
  MapPin,
  QrCode,
  RefreshCw,
  Scissors,
  ShieldCheck,
  Sliders,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ADMIN_TABS = [
  { href: "/admin", label: "Overview & Analytics", icon: Activity, exact: true },
  { href: "/admin/health", label: "AI & System Health", icon: HeartPulse, exact: false },
  { href: "/admin/users", label: "Users & Access", icon: Users, exact: false },
  { href: "/admin/catalogue", label: "Catalogue & CMS", icon: Scissors, exact: false },
  { href: "/admin/salons", label: "Pakistan Salons", icon: MapPin, exact: false },
  { href: "/admin/moderation", label: "QR Moderation", icon: QrCode, exact: false },
  { href: "/admin/config", label: "Config & Flags", icon: Sliders, exact: false },
  { href: "/admin/audit", label: "Audit & Exports", icon: FileClock, exact: false },
];

export function AdminNavTabs({ adminEmail }: { adminEmail: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [syncedAt, setSyncedAt] = useState<string>("");
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    setSyncedAt(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
  }, [pathname]);

  const handleRefresh = () => {
    setRefreshing(true);
    setSyncedAt(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
    window.dispatchEvent(new CustomEvent("stylesense:admin-refresh"));
    router.refresh();
    setTimeout(() => setRefreshing(false), 500);
  };

  const isActive = (href: string, exact: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="overflow-hidden rounded-3xl border border-[#32342E] bg-[#181917] p-5 text-[#F4F1EA] shadow-sm sm:p-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B69A70]/45 bg-[#B69A70]/15 px-3 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#E5CFA9]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Enterprise Command Center · v4.5
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Live System Operational
            </span>
            <span className="rounded-full border border-white/10 bg-[#262823] px-2.5 py-0.5 font-mono text-[10px] text-[#C2BEB4]">
              {process.env.NODE_ENV === "production" ? "PRODUCTION" : "LOCAL"}
            </span>
          </div>
          <h1 className="font-display mt-2 text-2xl font-semibold text-white sm:text-3xl">
            StyleSense AI Governance &amp; Operations
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="rounded-xl border border-white/10 bg-[#232520] px-3.5 py-2 text-xs">
            <p className="text-[10px] uppercase tracking-wider text-[#B8B4AA]">
              Admin · Synced {syncedAt || "now"}
            </p>
            <p className="font-mono text-xs font-semibold text-[#E5CFA9]">{adminEmail}</p>
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            aria-label="Refresh telemetry"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#262823] px-3.5 py-2.5 text-xs font-semibold text-[#F4F1EA] transition hover:border-[#D7BE96] hover:text-white"
          >
            <RefreshCw className={cn("h-3.5 w-3.5 text-[#D7BE96]", refreshing && "animate-spin")} aria-hidden="true" />
            Refresh
          </button>
        </div>
      </div>

      <nav
        aria-label="Admin Command Center navigation"
        className="mt-5 flex flex-wrap gap-2 border-t border-white/10 pt-4"
      >
        {ADMIN_TABS.map(({ href, label, icon: Icon, exact }) => {
          const active = isActive(href, exact);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition",
                active
                  ? "bg-[#D7BE96] text-[#181917]"
                  : "border border-white/10 bg-[#232520] text-[#D7D2C7] hover:border-[#B69A70]/60 hover:text-white"
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
