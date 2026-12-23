"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  FileClock,
  Scissors,
  ShieldCheck,
  Sliders,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ADMIN_TABS = [
  { href: "/admin", label: "Overview", icon: Activity, exact: true },
  { href: "/admin/config", label: "System Config", icon: Sliders, exact: false },
  { href: "/admin/catalogue", label: "Style & Celebrity CMS", icon: Scissors, exact: false },
  { href: "/admin/users", label: "Users & QR Moderation", icon: Users, exact: false },
  { href: "/admin/audit", label: "Audit Log", icon: FileClock, exact: false },
];

export function AdminNavTabs({ adminEmail }: { adminEmail: string }) {
  const pathname = usePathname();

  const isActive = (href: string, exact: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="overflow-hidden rounded-3xl border border-[#32342E] bg-[#1E1F1C] p-5 text-[#F7F5F0] shadow-xs sm:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#B69A70]/40 bg-[#B69A70]/15 px-3 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#E5CFA9]">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            RBAC Admin Console · v4.2
          </div>
          <h1 className="font-display mt-2 text-2xl font-semibold text-white sm:text-3xl">
            StyleSense AI Governance &amp; Operations
          </h1>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#262823] px-3.5 py-2 text-xs">
          <p className="text-[10px] uppercase tracking-wider text-[#B8B4AA]">Authenticated Admin</p>
          <p className="font-mono text-xs font-semibold text-[#E5CFA9]">{adminEmail}</p>
        </div>
      </div>

      <nav
        aria-label="Admin Console sections"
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
                "inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition",
                active
                  ? "bg-[#D7BE96] text-[#181917]"
                  : "border border-white/10 bg-[#262823] text-[#D7D2C7] hover:border-[#B69A70]/60 hover:text-white"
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
