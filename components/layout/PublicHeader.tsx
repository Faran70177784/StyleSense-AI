"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { Sparkles, Menu, X, ArrowRight } from "lucide-react";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

const PUBLIC_LINKS = [
  { href: "/catalogue/hairstyles", label: "Hairstyle Catalogue" },
  { href: "/catalogue/beards", label: "Beard Catalogue" },
  { href: "/salons", label: "Book a Salon (PK)" },
  { href: "/about", label: "About" },
  { href: "/privacy", label: "Privacy" },
];

export function PublicHeader() {
  const pathname = usePathname();
  const { status } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E7E3DA] bg-[#F7F5F0]/95 backdrop-blur print-hide">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        {/* Brand Wordmark */}
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#B69A70]/35 bg-[#242521] text-[#B69A70]">
            <Sparkles className="h-4 w-4" />
          </div>
          <div className="leading-none">
            <span className="font-display text-xl font-semibold tracking-tight text-[#20211F]">
              StyleSense
            </span>{" "}
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#565C4B]">
              AI
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-6 md:flex" aria-label="Primary navigation">
          {PUBLIC_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className={`text-sm font-medium transition-colors ${
                isActive(item.href)
                  ? "text-[#20211F] underline decoration-[#B69A70] decoration-2 underline-offset-8"
                  : "text-[#5F5E57] hover:text-[#20211F]"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-2.5 md:flex">
          <ThemeToggle className="h-10 w-10 px-0" />
          {status === "authenticated" ? (
            <Link
              href="/dashboard"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#242521] px-4 text-sm font-semibold text-white transition hover:bg-[#32342E]"
            >
              Open Dashboard
              <ArrowRight className="h-4 w-4 text-[#B69A70]" />
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex h-10 items-center rounded-xl px-3.5 text-sm font-medium text-[#20211F] transition hover:bg-[#E7E3DA]/60"
              >
                Log In
              </Link>
              <Link
                href="/register"
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#242521] px-4 text-sm font-semibold text-white transition hover:bg-[#32342E]"
              >
                Get Started
                <ArrowRight className="h-3.5 w-3.5 text-[#B69A70]" />
              </Link>
            </>
          )}
        </div>

        {/* Mobile Controls */}
        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle className="h-9 w-9 px-0" />
          <Link
            href={status === "authenticated" ? "/dashboard" : "/register"}
            className="inline-flex h-9 items-center rounded-lg bg-[#242521] px-3 text-xs font-semibold text-white"
          >
            {status === "authenticated" ? "Dashboard" : "Get Started"}
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-public-nav"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E7E3DA] bg-white text-[#20211F]"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          id="mobile-public-nav"
          aria-label="Mobile navigation"
          className="border-t border-[#E7E3DA] bg-[#FFFFFF] px-4 py-4 md:hidden"
        >
          <div className="flex flex-col space-y-1">
            {PUBLIC_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                aria-current={isActive(item.href) ? "page" : undefined}
                className={`rounded-xl px-3 py-2.5 text-sm font-medium ${
                  isActive(item.href)
                    ? "bg-[#F7F5F0] font-semibold text-[#20211F]"
                    : "text-[#5F5E57] hover:bg-[#F7F5F0] hover:text-[#20211F]"
                }`}
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/contact"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3 py-2.5 text-sm font-medium text-[#5F5E57] hover:bg-[#F7F5F0] hover:text-[#20211F]"
            >
              Contact
            </Link>
            {status !== "authenticated" && (
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-semibold text-[#20211F] hover:bg-[#F7F5F0]"
              >
                Log In
              </Link>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
