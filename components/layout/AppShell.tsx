"use client";

import { useEffect, useState } from "react";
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
  MessageSquareText,
  CalendarCheck2,
  Search,
  ShieldCheck,
  Star,
  MapPin,
} from "lucide-react";
import { StylistDrawer } from "@/components/assistant/StylistDrawer";
import { CommandPalette } from "@/components/ui/CommandPalette";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/analyze", label: "Analyze", icon: Camera },
  { href: "/celebrities", label: "Celebrity Looks", icon: Star },
  { href: "/assistant", label: "AI Stylist", icon: MessageSquareText },
  { href: "/routine", label: "Routine", icon: CalendarCheck2 },
  { href: "/catalogue/hairstyles", label: "Catalogue", icon: Scissors },
  { href: "/salons", label: "Book a Salon (PK)", icon: MapPin },
  { href: "/saved", label: "Saved", icon: Bookmark },
  { href: "/history", label: "History", icon: History },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const isAdmin = (session?.user as { role?: string } | undefined)?.role === "admin";
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const isActive = (href: string) => {
    if (href === "/catalogue/hairstyles") {
      return pathname.startsWith("/catalogue");
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <div className="min-h-screen bg-[#F7F5F0] pb-20 text-[#20211F] lg:flex lg:pb-0">
      {/* Desktop Sidebar */}
      <aside className="print-hide hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-[#E7E3DA] lg:bg-white dark:lg:border-[#32342E] dark:lg:bg-[#181917]">
        <div className="flex h-16 items-center gap-2.5 border-b border-[#E7E3DA] px-6 dark:border-[#32342E]">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#B69A70]/35 bg-[#242521] text-[#B69A70] dark:border-[#D7BE96]/40 dark:bg-[#262823] dark:text-[#D7BE96]">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <p className="font-display text-lg font-semibold leading-none text-[#20211F] dark:text-[#F4F1EA]">
                StyleSense AI
              </p>
              <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#565C4B] dark:text-[#D7BE96]">
                Advisory Studio
              </p>
            </div>
          </Link>
        </div>

        {/* Quick Search / Command Palette Trigger */}
        <div className="px-3 pt-3">
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="flex w-full items-center justify-between rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-xs text-[#5F5E57] transition hover:border-[#B69A70] hover:text-[#20211F] dark:border-[#32342E] dark:bg-[#232520] dark:text-[#C2BEB4] dark:hover:border-[#D7BE96] dark:hover:text-[#F4F1EA]"
          >
            <span className="inline-flex items-center gap-2">
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              Quick Jump...
            </span>
            <kbd className="rounded border border-[#E7E3DA] bg-white px-1.5 py-0.5 font-mono text-[10px] text-[#5F5E57] dark:border-[#3A3D36] dark:bg-[#181917] dark:text-[#C2BEB4]">
              Ctrl K
            </kbd>
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-3" aria-label="Dashboard navigation">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(href) ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                isActive(href)
                  ? "bg-[#F7F5F0] font-semibold text-[#20211F] ring-1 ring-[#B69A70]/45 dark:bg-[#242621] dark:text-[#F4F1EA] dark:ring-[#D7BE96]/55"
                  : "text-[#5F5E57] hover:bg-[#F7F5F0]/70 hover:text-[#20211F] dark:text-[#C2BEB4] dark:hover:bg-[#232520] dark:hover:text-[#F4F1EA]"
              )}
            >
              <Icon
                className={cn(
                  "h-4 w-4 shrink-0",
                  isActive(href)
                    ? "text-[#565C4B] dark:text-[#D7BE96]"
                    : "text-[#5F5E57] dark:text-[#C2BEB4]"
                )}
                aria-hidden="true"
              />
              {label}
            </Link>
          ))}
          {isAdmin && (
            <Link
              href="/admin"
              aria-current={isActive("/admin") ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                isActive("/admin")
                  ? "bg-[#F7F5F0] font-semibold text-[#20211F] ring-1 ring-[#B69A70]/45 dark:bg-[#242621] dark:text-[#F4F1EA] dark:ring-[#D7BE96]/55"
                  : "text-[#5F5E57] hover:bg-[#F7F5F0]/70 hover:text-[#20211F] dark:text-[#C2BEB4] dark:hover:bg-[#232520] dark:hover:text-[#F4F1EA]"
              )}
            >
              <ShieldCheck
                className={cn(
                  "h-4 w-4 shrink-0",
                  isActive("/admin")
                    ? "text-[#565C4B] dark:text-[#D7BE96]"
                    : "text-[#5F5E57] dark:text-[#C2BEB4]"
                )}
                aria-hidden="true"
              />
              Admin Console
            </Link>
          )}
        </nav>

        <div className="space-y-2.5 border-t border-[#E7E3DA] p-4 dark:border-[#32342E]">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#242521] px-3 py-2 text-xs font-semibold text-[#F7F5F0] transition hover:bg-[#2F312B]"
          >
            <MessageSquareText className="h-3.5 w-3.5 text-[#B69A70]" aria-hidden="true" />
            Ask AI Stylist Drawer
          </button>

          <div className="flex items-center justify-between gap-2 px-1">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[#20211F] dark:text-[#F4F1EA]">
                {session?.user?.name || "Signed In"}
              </p>
              <p className="truncate text-xs text-[#5F5E57] dark:text-[#C2BEB4]">
                {session?.user?.email}
              </p>
            </div>
            <ThemeToggle className="h-9 w-9 shrink-0 px-0" />
          </div>
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/" })}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#E7E3DA] bg-[#F7F5F0]/60 px-3 py-2 text-sm font-medium text-[#20211F] transition hover:bg-[#E7E3DA]/50 dark:border-[#32342E] dark:bg-[#232520] dark:text-[#F4F1EA] dark:hover:bg-[#2D302A]"
          >
            <LogOut className="h-4 w-4 text-[#5F5E57] dark:text-[#C2BEB4]" aria-hidden="true" />
            Log Out
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="print-hide sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#E7E3DA] bg-[#F7F5F0]/95 px-4 backdrop-blur dark:border-[#32342E] dark:bg-[#181917]/95 lg:hidden">
        <Link href="/dashboard" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#B69A70]/35 bg-[#242521] text-[#B69A70]">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </div>
          <span className="font-display text-lg font-semibold text-[#20211F]">StyleSense AI</span>
        </Link>
        <div className="flex items-center gap-1">
          <ThemeToggle className="h-8 w-8 border-transparent bg-transparent px-0" />
          {isAdmin && (
            <Link
              href="/admin"
              className="rounded-lg p-2 text-[#565C4B] hover:bg-[#E7E3DA]/50 dark:text-[#D7BE96]"
              aria-label="Admin Console"
              title="Admin Console"
            >
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </Link>
          )}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="rounded-lg p-2 text-[#5F5E57] hover:bg-[#E7E3DA]/50 hover:text-[#20211F]"
            aria-label="Open AI Stylist Drawer"
          >
            <MessageSquareText className="h-5 w-5 text-[#565C4B]" aria-hidden="true" />
          </button>
          <Link
            href="/settings"
            className="rounded-lg p-2 text-[#5F5E57] hover:bg-[#E7E3DA]/50 hover:text-[#20211F]"
            aria-label="Profile and Settings"
          >
            <Settings className="h-5 w-5" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/" })}
            className="rounded-lg p-2 text-[#5F5E57] hover:bg-[#E7E3DA]/50 hover:text-[#20211F]"
            aria-label="Log Out"
          >
            <LogOut className="h-5 w-5" aria-hidden="true" />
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
        className="print-hide fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-[#E7E3DA] bg-white dark:border-[#32342E] dark:bg-[#181917] lg:hidden"
      >
        {[
          NAV_ITEMS[0],
          NAV_ITEMS[1],
          NAV_ITEMS[2],
          NAV_ITEMS[3],
          NAV_ITEMS[5],
        ].map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={isActive(href) ? "page" : undefined}
            className={cn(
              "flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium",
              isActive(href) ? "font-semibold text-[#20211F]" : "text-[#5F5E57]"
            )}
          >
            <Icon
              className={cn("h-5 w-5", isActive(href) ? "text-[#565C4B]" : "text-[#5F5E57]")}
              aria-hidden="true"
            />
            <span>{label}</span>
          </Link>
        ))}
      </nav>

      <StylistDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onOpenStylistDrawer={() => setDrawerOpen(true)}
      />
    </div>
  );
}
