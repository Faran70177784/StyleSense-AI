"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { useSession } from "next-auth/react";
import {
  Bookmark,
  CalendarCheck2,
  Camera,
  History,
  LayoutDashboard,
  MapPin,
  MessageSquareText,
  Scissors,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  X,
} from "lucide-react";

interface CommandItem {
  id: string;
  label: string;
  hint: string;
  href?: string;
  onRun?: () => void;
  icon: typeof LayoutDashboard;
}

export function CommandPalette({
  open,
  onClose,
  onOpenStylistDrawer,
}: {
  open: boolean;
  onClose: () => void;
  onOpenStylistDrawer: () => void;
}) {
  const router = useRouter();
  const { data: session } = useSession();
  const isAdmin = (session?.user as { role?: string } | undefined)?.role === "admin";
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!open) return;
    setQuery("");
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const items: CommandItem[] = useMemo(
    () => [
      {
        id: "drawer",
        label: "Quick Ask AI Stylist Drawer",
        hint: "Slide-over consultation",
        icon: Sparkles,
        onRun: () => {
          onClose();
          onOpenStylistDrawer();
        },
      },
      ...(isAdmin
        ? [
            {
              id: "admin",
              label: "Admin Console (RBAC)",
              hint: "/admin",
              href: "/admin",
              icon: ShieldCheck,
            },
          ]
        : []),
      {
        id: "celebrities",
        label: "Celebrity Lookbook & Face-Match Studio",
        hint: "/celebrities",
        href: "/celebrities",
        icon: Star,
      },
      {
        id: "assistant",
        label: "AI Stylist Assistant",
        hint: "/assistant",
        href: "/assistant",
        icon: MessageSquareText,
      },
      {
        id: "routine",
        label: "Daily Grooming Routine & Cut Tracker",
        hint: "/routine",
        href: "/routine",
        icon: CalendarCheck2,
      },
      {
        id: "analyze",
        label: "Start New Photo Analysis",
        hint: "/analyze",
        href: "/analyze",
        icon: Camera,
      },
      {
        id: "dashboard",
        label: "Personal Grooming Dashboard",
        hint: "/dashboard",
        href: "/dashboard",
        icon: LayoutDashboard,
      },
      {
        id: "hairstyles",
        label: "Hairstyle Catalogue",
        hint: "/catalogue/hairstyles",
        href: "/catalogue/hairstyles",
        icon: Scissors,
      },
      {
        id: "beards",
        label: "Beard Style Catalogue",
        hint: "/catalogue/beards",
        href: "/catalogue/beards",
        icon: Scissors,
      },
      {
        id: "salons",
        label: "Book a Salon in Pakistan (PK Directory)",
        hint: "/salons",
        href: "/salons",
        icon: MapPin,
      },
      {
        id: "saved",
        label: "Saved Styles, Try-On Lookbook & Barber Cards",
        hint: "/saved",
        href: "/saved",
        icon: Bookmark,
      },
      {
        id: "history",
        label: "Analysis Session History",
        hint: "/history",
        href: "/history",
        icon: History,
      },
      {
        id: "settings",
        label: "Profile, Unisex Settings & Privacy",
        hint: "/settings",
        href: "/settings",
        icon: Settings,
      },
    ],
    [isAdmin, onClose, onOpenStylistDrawer]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) => i.label.toLowerCase().includes(q) || i.hint.toLowerCase().includes(q)
    );
  }, [items, query]);

  if (!open || typeof document === "undefined") return null;

  const dialog = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#242521]/60 px-4 pt-20 backdrop-blur-xs print-hide"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-3xl border border-[#E7E3DA] bg-white shadow-2xl">
        <div className="flex items-center gap-2 border-b border-[#E7E3DA] px-4 py-3">
          <Search className="h-4 w-4 text-[#5F5E57]" aria-hidden="true" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to workspace, tool, or stylist action..."
            aria-label="Search commands"
            className="flex-1 bg-transparent text-sm text-[#20211F] placeholder:text-[#5F5E57] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="rounded-lg p-1 text-[#5F5E57] hover:bg-[#F7F5F0]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <ul className="max-h-80 divide-y divide-[#E7E3DA]/60 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <li className="px-4 py-6 text-center text-xs text-[#5F5E57]">
              No matching shortcuts found.
            </li>
          ) : (
            filtered.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      if (item.onRun) {
                        item.onRun();
                      } else if (item.href) {
                        onClose();
                        router.push(item.href);
                      }
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left text-xs transition-colors hover:bg-[#F7F5F0]"
                  >
                    <span className="flex items-center gap-2.5 font-semibold text-[#20211F]">
                      <Icon className="h-4 w-4 text-[#565C4B]" aria-hidden="true" />
                      {item.label}
                    </span>
                    <span className="font-mono text-[11px] text-[#5F5E57]">{item.hint}</span>
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </div>
    </div>
  );

  return createPortal(dialog, document.body);
}
