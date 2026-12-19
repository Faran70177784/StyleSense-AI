import Link from "next/link";
import { Sparkles, ShieldCheck, ExternalLink } from "lucide-react";

export function PublicFooter() {
  return (
    <footer className="border-t border-[#E7E3DA] bg-[#242521] text-[#D7D2C7] print-hide">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#B69A70]/40 bg-[#2E302B] text-[#B69A70]">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <p className="font-display text-lg font-semibold text-white">StyleSense AI</p>
                <p className="text-xs text-[#B69A70]">Your Face. Your Style. Your Confidence.</p>
              </div>
            </div>
            <p className="mt-4 max-w-sm text-xs leading-relaxed text-[#A8A49B]">
              Personal hairstyle, beard, and grooming advisory combining browser-side facial
              proportions, transparent multi-factor matching, and structured Barber Reference Cards.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] text-[#E7E3DA]">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#B69A70]" />
              On-device landmarks · Zero model training on user photos
            </div>
          </div>

          {/* Product */}
          <div className="lg:col-span-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-white">Product</h2>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link href="/register" className="transition hover:text-white">
                  Start Style Analysis
                </Link>
              </li>
              <li>
                <Link href="/login" className="transition hover:text-white">
                  Sign In
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="transition hover:text-white">
                  Client Dashboard
                </Link>
              </li>
            </ul>
          </div>

          {/* Catalogues */}
          <div className="lg:col-span-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-white">
              Catalogues
            </h2>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link href="/catalogue/hairstyles" className="transition hover:text-white">
                  Hairstyle Library
                </Link>
              </li>
              <li>
                <Link href="/catalogue/beards" className="transition hover:text-white">
                  Beard Guide
                </Link>
              </li>
            </ul>
          </div>

          {/* Governance & Info */}
          <div className="lg:col-span-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-white">
              Transparency
            </h2>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link href="/about" className="transition hover:text-white">
                  About &amp; Methodology
                </Link>
              </li>
              <li>
                <Link href="/contact" className="transition hover:text-white">
                  Contact
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="transition hover:text-white">
                  Privacy &amp; Consent Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="transition hover:text-white">
                  Terms &amp; Conditions
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Disclaimer & Creator Attribution */}
        <div className="mt-10 flex flex-col justify-between gap-4 border-t border-white/10 pt-6 text-[11px] text-[#B8B4AA] sm:flex-row sm:items-center">
          <p className="max-w-xl">
            Responsible Advisory Notice: Facial measurements, style rankings, and virtual previews
            are grooming guidance only—not guaranteed predictions of personal appearance.
          </p>
          <div className="flex flex-col gap-1 sm:items-end">
            <a
              href="https://github.com/Faran70177784/StyleSense-AI"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-semibold text-[#E5CFA9] transition hover:text-white"
            >
              Crafted &amp; Engineered by Syed Faran Ali
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
            <p className="text-[#9A968D]">
              &copy; {new Date().getFullYear()} StyleSense AI · Release v4.1-final
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
