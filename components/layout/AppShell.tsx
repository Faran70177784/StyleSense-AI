"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import {
  LayoutDashboard,
  Camera,
  Scissors,
  Bookmark,
  History,
  Settings,
  LogOut,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/analyze", label: "Analyze", icon: Camera },
  { href: "/catalogue/hairstyles", label: "Catalogue", icon: Scissors },
  { href: "/saved", label: "Saved", icon: Bookmark },
  { href: "/history", label: "History", icon: History },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data: session } = useSession();

  const isActive = (href: string) => {
    if (href === "/catalogue/hairstyles") {
      return pathname.startsWith("/catalogue");
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <div className="min-h-screen bg-[#F7F5F0] pb-20 text-[#20211F] lg:flex lg:pb-0">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-[#E7E3DA] lg:bg-white print-hide">
        <div className="flex h-16 items-center gap-2.5 border-b border-[#E7E3DA] px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#B69A70]/35 bg-[#242521] text-[#B69A70]">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <p className="font-display text-lg font-semibold leading-none text-[#20211F]">
                StyleSense AI
              </p>
              <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#737A66]">
                Advisory Studio
              </p>
            </div>
          </Link>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Dashboard navigation">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(href) ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                isActive(href)
                  ? "bg-[#F7F5F0] font-semibold text-[#20211F] ring-1 ring-[#B69A70]/45"
                  : "text-[#77766F] hover:bg-[#F7F5F0]/70 hover:text-[#20211F]"
              )}
            >
              <Icon
                className={cn("h-4 w-4 shrink-0", isActive(href) ? "text-[#737A66]" : "text-[#77766F]")}
              />
              {label}
            </Link>
          ))}
        </nav>

        <div className="border-t border-[#E7E3DA] p-4">
          <div className="mb-3 truncate px-1">
            <p className="truncate text-sm font-semibold text-[#20211F]">
              {session?.user?.name || "Signed In"}
            </p>
            <p className="truncate text-xs text-[#77766F]">{session?.user?.email}</p>
          </div>
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/" })}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#E7E3DA] bg-[#F7F5F0]/60 px-3 py-2 text-sm font-medium text-[#20211F] transition hover:bg-[#E7E3DA]/50"
          >
            <LogOut className="h-4 w-4 text-[#77766F]" />
            Log Out
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#E7E3DA] bg-[#F7F5F0]/95 px-4 backdrop-blur lg:hidden print-hide">
        <Link href="/dashboard" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#B69A70]/35 bg-[#242521] text-[#B69A70]">
            <Sparkles className="h-4 w-4" />
          </div>
          <span className="font-display text-lg font-semibold text-[#20211F]">StyleSense AI</span>
        </Link>
        <div className="flex items-center gap-1.5">
          <Link
            href="/settings"
            className="rounded-lg p-2 text-[#77766F] hover:bg-[#E7E3DA]/50 hover:text-[#20211F]"
            aria-label="Profile and Settings"
          >
            <Settings className="h-5 w-5" />
          </Link>
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/" })}
            className="rounded-lg p-2 text-[#77766F] hover:bg-[#E7E3DA]/50 hover:text-[#20211F]"
            aria-label="Log Out"
          >
            <LogOut className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 lg:pl-64">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">{children}</div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile dashboard navigation"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-[#E7E3DA] bg-white lg:hidden print-hide"
      >
        {NAV_ITEMS.slice(0, 5).map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={isActive(href) ? "page" : undefined}
            className={cn(
              "flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium",
              isActive(href) ? "font-semibold text-[#20211F]" : "text-[#77766F]"
            )}
          >
            <Icon className={cn("h-5 w-5", isActive(href) ? "text-[#B69A70]" : "text-[#77766F]")} />
            <span>{label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
