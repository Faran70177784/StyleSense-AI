"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  BadgeCheck,
  Building2,
  Check,
  Copy,
  ExternalLink,
  Globe,
  Loader2,
  MapPin,
  MessageCircle,
  Plus,
  Scissors,
  Search,
  Sparkles,
  Store,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PublicFooter } from "@/components/layout/PublicFooter";
import { PublicHeader } from "@/components/layout/PublicHeader";
import { SALON_CITIES, type SalonBookingType, type SalonCategory, type SalonCity, type SalonPriceTier } from "@/lib/salon-constants";

interface SalonItem {
  id: string;
  slug: string;
  name: string;
  city: SalonCity;
  area: string;
  address: string;
  category: SalonCategory;
  bookingType: SalonBookingType;
  bookingUrl: string;
  websiteUrl: string | null;
  whatsappNumber: string | null;
  googleMapsUrl: string | null;
  priceTier: SalonPriceTier;
  startingPricePkr: number | null;
  specialties: string[];
  description: string;
  isVerified: boolean;
  isFeatured: boolean;
  outboundClicks: number;
  lastVerifiedAt: string | null;
}

interface SavedBarberCardOption {
  _id: string;
  styleName: string;
  category: string;
  beardStyleName?: string;
  mustacheStyleName?: string;
  hairColorTone?: string;
  shareToken?: string;
  isPublicShared?: boolean;
  barberScript?: string;
  barberSpec?: {
    topStyle?: string;
    topLength?: string;
    sideStyle?: string;
    fadeType?: string;
    backStyle?: string;
    beardDetails?: string;
  };
}

const SPECIALTY_CHIPS = [
  "Fade & Taper",
  "Beard Sculpting",
  "Women's Haircut & Styling",
  "Keratin & Color",
  "Instant Online Slots",
];

const PRICE_TIER_LABELS: Record<SalonPriceTier, string> = {
  budget: "PKR · Budget",
  mid: "PKR · Mid-Range",
  luxury: "PKR · Luxury",
};

const BOOKING_TYPE_LABELS: Record<SalonBookingType, string> = {
  direct_web: "Direct Website",
  whatsapp: "WhatsApp Booking",
  platform_marketplace: "Online Booking Platform",
};

function buildBlueprintText(card: SavedBarberCardOption | null): string {
  if (!card) return "";
  const origin = typeof window !== "undefined" ? window.location.origin : "https://stylesense-ai-redesign.vercel.app";
  const shareUrl =
    card.isPublicShared && card.shareToken ? `${origin}/card/${card.shareToken}` : "";

  const parts = [`StyleSense AI Look: ${card.styleName}`];
  if (card.beardStyleName) parts.push(`Beard: ${card.beardStyleName}`);
  if (card.mustacheStyleName) parts.push(`Mustache: ${card.mustacheStyleName}`);
  if (card.hairColorTone) parts.push(`Color Tone: ${card.hairColorTone}`);
  if (card.barberScript) {
    parts.push(`Barber Script: ${card.barberScript}`);
  } else if (card.barberSpec) {
    const specBits = [
      card.barberSpec.topStyle && `Top: ${card.barberSpec.topStyle}`,
      card.barberSpec.sideStyle && `Sides: ${card.barberSpec.sideStyle}`,
      card.barberSpec.fadeType && `Fade: ${card.barberSpec.fadeType}`,
    ].filter(Boolean);
    if (specBits.length > 0) parts.push(specBits.join(" | "));
  }
  if (shareUrl) parts.push(`Zero-PII Barber Blueprint QR: ${shareUrl}`);
  return parts.join("\n");
}

function buildWhatsAppUrl(salon: SalonItem, card: SavedBarberCardOption | null): string {
  const intro = card
    ? `Assalam-o-Alaikum ${salon.name}, I would like to book an appointment.\n\n${buildBlueprintText(card)}`
    : `Assalam-o-Alaikum ${salon.name}, I found your salon on StyleSense AI and would like to book a grooming appointment.`;
  const encoded = encodeURIComponent(intro);
  if (salon.whatsappNumber) {
    const digits = salon.whatsappNumber.replace(/[^\d]/g, "");
    const pkDigits = digits.startsWith("03") ? `92${digits.slice(1)}` : digits;
    if (pkDigits.length >= 10) {
      return `https://wa.me/${pkDigits}?text=${encoded}`;
    }
  }
  return `https://wa.me/?text=${encoded}`;
}

export function PakistanSalonsDirectory() {
  const { status: authStatus } = useSession();
  const searchParams = useSearchParams();

  const initialCategory = (searchParams.get("category") || "all").toLowerCase();
  const initialCity = searchParams.get("city") || "all";
  const initialCardId = searchParams.get("cardId") || "";

  const [salons, setSalons] = useState<SalonItem[]>([]);
  const [directoryEnabled, setDirectoryEnabled] = useState(true);
  const [disabledMessage, setDisabledMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [city, setCity] = useState<string>(
    (SALON_CITIES as readonly string[]).includes(initialCity) ? initialCity : "all"
  );
  const [category, setCategory] = useState<string>(
    initialCategory === "mens" || initialCategory === "womens" || initialCategory === "unisex"
      ? initialCategory
      : "all"
  );
  const [bookingType, setBookingType] = useState<string>("all");
  const [priceTier, setPriceTier] = useState<string>("all");
  const [specialty, setSpecialty] = useState<string>("");
  const [search, setSearch] = useState<string>("");

  const [cards, setCards] = useState<SavedBarberCardOption[]>([]);
  const [selectedCardId, setSelectedCardId] = useState<string>(initialCardId);
  const [toast, setToast] = useState<string>("");

  // Partner application modal state
  const [applyOpen, setApplyOpen] = useState(false);
  const [applySubmitting, setApplySubmitting] = useState(false);
  const [applyError, setApplyError] = useState("");
  const [applySuccess, setApplySuccess] = useState("");
  const [formState, setFormState] = useState({
    name: "",
    city: "Lahore" as SalonCity,
    area: "",
    address: "",
    category: "mens" as SalonCategory,
    bookingType: "direct_web" as SalonBookingType,
    bookingUrl: "",
    whatsappNumber: "",
    priceTier: "mid" as SalonPriceTier,
    startingPricePkr: "2000",
    specialties: "Fade & Taper, Beard Sculpting",
    description: "",
    submittedByEmail: "",
  });

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? "" : prev));
    }, 4500);
  }, []);

  const loadSalons = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (city !== "all") params.set("city", city);
      if (category !== "all") params.set("category", category);
      if (bookingType !== "all") params.set("bookingType", bookingType);
      if (priceTier !== "all") params.set("priceTier", priceTier);
      if (specialty) params.set("specialty", specialty);
      if (search.trim()) params.set("search", search.trim());

      const res = await fetch(`/api/salons?${params.toString()}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to load Pakistan salon directory.");
      setDirectoryEnabled(data.enabled !== false);
      setDisabledMessage(data.message || "");
      setSalons(data.salons || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load salons.");
    } finally {
      setLoading(false);
    }
  }, [city, category, bookingType, priceTier, specialty, search]);

  useEffect(() => {
    loadSalons();
  }, [loadSalons]);

  useEffect(() => {
    if (authStatus !== "authenticated") return;
    let active = true;
    fetch("/api/barber-cards", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data?.cards) return;
        const list = data.cards as SavedBarberCardOption[];
        setCards(list);
        setSelectedCardId((prev) => {
          if (prev && list.some((c) => c._id === prev)) return prev;
          return list[0]?._id || "";
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [authStatus]);

  const selectedCard = useMemo(
    () => cards.find((c) => c._id === selectedCardId) ?? null,
    [cards, selectedCardId]
  );

  async function handleBookOnline(salon: SalonItem) {
    // 1. Track anonymized click (fire-and-update UI optimistically)
    fetch(`/api/salons/${salon.id}/track-click`, { method: "POST" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.outboundClicks) {
          setSalons((prev) =>
            prev.map((s) => (s.id === salon.id ? { ...s, outboundClicks: data.outboundClicks } : s))
          );
        }
      })
      .catch(() => {});

    // 2. Copy Blueprint script + Zero-PII QR URL if signed in with a card
    if (selectedCard) {
      const text = buildBlueprintText(selectedCard);
      try {
        await navigator.clipboard.writeText(text);
        showToast(
          `Copied "${selectedCard.styleName}" barber blueprint to clipboard — opening ${salon.name}.`
        );
      } catch {
        showToast(`Opening ${salon.name} booking portal.`);
      }
    } else {
      showToast(`Opening ${salon.name} official booking link.`);
    }

    // 3. Open official booking URL safely
    const targetUrl =
      salon.bookingType === "whatsapp" ? buildWhatsAppUrl(salon, selectedCard) : salon.bookingUrl;
    window.open(targetUrl, "_blank", "noopener,noreferrer");
  }

  async function handleCopyBlueprintOnly() {
    if (!selectedCard) return;
    try {
      await navigator.clipboard.writeText(buildBlueprintText(selectedCard));
      showToast(`Copied "${selectedCard.styleName}" blueprint & QR link.`);
    } catch {
      showToast("Could not copy automatically. Please copy from your Barber Card.");
    }
  }

  async function handleApplySubmit(e: React.FormEvent) {
    e.preventDefault();
    setApplySubmitting(true);
    setApplyError("");
    setApplySuccess("");
    try {
      const specialtiesList = formState.specialties
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch("/api/salons/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formState.name,
          city: formState.city,
          area: formState.area,
          address: formState.address,
          category: formState.category,
          bookingType: formState.bookingType,
          bookingUrl: formState.bookingUrl,
          whatsappNumber: formState.whatsappNumber || undefined,
          priceTier: formState.priceTier,
          startingPricePkr: formState.startingPricePkr
            ? Number(formState.startingPricePkr)
            : undefined,
          specialties: specialtiesList,
          description: formState.description || undefined,
          submittedByEmail: formState.submittedByEmail || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not submit salon application.");
      setApplySuccess(
        data.message || "Submitted! Your salon will appear publicly after Admin verification."
      );
      setFormState({
        name: "",
        city: "Lahore",
        area: "",
        address: "",
        category: "mens",
        bookingType: "direct_web",
        bookingUrl: "",
        whatsappNumber: "",
        priceTier: "mid",
        startingPricePkr: "2000",
        specialties: "Fade & Taper, Beard Sculpting",
        description: "",
        submittedByEmail: "",
      });
    } catch (err) {
      setApplyError(err instanceof Error ? err.message : "Submission failed.");
    } finally {
      setApplySubmitting(false);
    }
  }

  const content = (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      {/* Executive Header */}
      <section className="rounded-3xl border border-[#E7E3DA] bg-[#242521] p-6 text-[#F7F5F0] shadow-xs sm:p-8 dark:border-[#32342E] dark:bg-[#181917]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B69A70]/45 bg-[#B69A70]/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D7BE96]">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              Pakistan Online Salon Directory · Direct Booking Bridge
            </span>
            <h1 className="font-display mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Book Verified Salons Across Pakistan
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#D7D2C7]">
              Carry your StyleSense AI facial-proportion blueprint straight to top barbershops,
              women&apos;s hair studios, and verified Pakistani booking platforms in Lahore,
              Islamabad, Rawalpindi, Karachi, Faisalabad, and Multan.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setApplyError("");
              setApplySuccess("");
              setApplyOpen(true);
            }}
            data-testid="open-list-salon-modal"
            className="inline-flex items-center gap-2 rounded-xl bg-[#D7BE96] px-4 py-2.5 text-xs font-semibold text-[#181917] transition hover:bg-[#E4CFAF]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            List Your Salon in Pakistan
          </button>
        </div>
      </section>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          data-testid="salon-booking-toast"
          className="flex items-center gap-2.5 rounded-2xl border border-[#737A66]/40 bg-[#737A66]/15 px-4 py-3 text-xs font-medium text-[#20211F] dark:border-[#9CA787]/40 dark:bg-[#23261F] dark:text-[#F4F1EA]"
        >
          <Check className="h-4 w-4 shrink-0 text-[#565C4B] dark:text-[#D7BE96]" aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}

      {/* StyleSense Match Banner (Authenticated Blueprint Selector) */}
      {authStatus === "authenticated" ? (
        <section
          aria-label="Attach Your Barber Blueprint"
          className="rounded-3xl border border-[#B69A70]/45 bg-white p-5 shadow-xs dark:border-[#32342E] dark:bg-[#1E201D]"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#B69A70] dark:text-[#D7BE96]" aria-hidden="true" />
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#7A6136] dark:text-[#D7BE96]">
                  Ready to Attach Your Blueprint
                </p>
              </div>
              {cards.length > 0 ? (
                <p className="mt-1 text-xs text-[#5F5E57] dark:text-[#C2BEB4]">
                  Select a saved Barber Card below. Clicking any salon booking button copies your
                  &ldquo;Read This to Your Barber&rdquo; script &amp; Zero-PII QR link automatically.
                </p>
              ) : (
                <p className="mt-1 text-xs text-[#5F5E57] dark:text-[#C2BEB4]">
                  You haven&apos;t saved a Barber Card yet.{" "}
                  <Link href="/analyze" className="font-semibold text-[#20211F] underline dark:text-[#D7BE96]">
                    Run a quick face scan
                  </Link>{" "}
                  to generate a custom salon blueprint.
                </p>
              )}
            </div>

            {cards.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <label htmlFor="salon-blueprint-select" className="sr-only">
                  Select Saved Barber Card
                </label>
                <select
                  id="salon-blueprint-select"
                  value={selectedCardId}
                  onChange={(e) => setSelectedCardId(e.target.value)}
                  className="max-w-xs rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-xs font-medium text-[#20211F] focus:border-[#B69A70] focus:outline-none dark:border-[#32342E] dark:bg-[#181917] dark:text-[#F4F1EA]"
                >
                  {cards.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.styleName}
                      {c.beardStyleName ? ` + ${c.beardStyleName}` : ""}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleCopyBlueprintOnly}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-xs font-semibold text-[#20211F] transition hover:border-[#B69A70] dark:border-[#32342E] dark:bg-[#181917] dark:text-[#F4F1EA]"
                >
                  <Copy className="h-3.5 w-3.5 text-[#7A6136] dark:text-[#D7BE96]" aria-hidden="true" />
                  Copy Blueprint
                </button>
              </div>
            )}
          </div>
        </section>
      ) : (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E7E3DA] bg-white px-5 py-3.5 text-xs shadow-xs dark:border-[#32342E] dark:bg-[#1E201D]">
          <p className="text-[#5F5E57] dark:text-[#C2BEB4]">
            <strong className="text-[#20211F] dark:text-[#F4F1EA]">Want to attach a Zero-PII Barber Blueprint?</strong>{" "}
            Sign in to auto-copy your exact haircut &amp; guard specs when booking.
          </p>
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#242521] px-4 py-1.5 text-xs font-semibold text-[#F7F5F0] hover:bg-[#32342E] dark:bg-[#D7BE96] dark:text-[#181917]"
          >
            Sign In to Attach Look
          </Link>
        </section>
      )}

      {/* Smart Filter Bar */}
      <section
        aria-label="Filter Pakistan Salons"
        className="space-y-4 rounded-3xl border border-[#E7E3DA] bg-white p-5 shadow-xs dark:border-[#32342E] dark:bg-[#1E201D]"
      >
        {/* City Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCity("all")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              city === "all"
                ? "bg-[#242521] text-[#F7F5F0] dark:bg-[#D7BE96] dark:text-[#181917]"
                : "border border-[#E7E3DA] bg-[#FCFBF8] text-[#5F5E57] hover:border-[#B69A70] dark:border-[#32342E] dark:bg-[#181917] dark:text-[#C2BEB4]"
            }`}
          >
            All Pakistan
          </button>
          {SALON_CITIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCity(c)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                city === c
                  ? "bg-[#242521] text-[#F7F5F0] dark:bg-[#D7BE96] dark:text-[#181917]"
                  : "border border-[#E7E3DA] bg-[#FCFBF8] text-[#5F5E57] hover:border-[#B69A70] dark:border-[#32342E] dark:bg-[#181917] dark:text-[#C2BEB4]"
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        {/* Search + Dropdown Filters */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5F5E57]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search salon, area (Gulberg, DHA, F-7)..."
              className="w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] py-2 pl-9 pr-3 text-xs text-[#20211F] focus:border-[#B69A70] focus:outline-none dark:border-[#32342E] dark:bg-[#181917] dark:text-[#F4F1EA]"
            />
          </div>

          <select
            aria-label="Category filter"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-xs font-medium text-[#20211F] focus:border-[#B69A70] focus:outline-none dark:border-[#32342E] dark:bg-[#181917] dark:text-[#F4F1EA]"
          >
            <option value="all">All Categories</option>
            <option value="mens">Men&apos;s Barbers &amp; Grooming</option>
            <option value="womens">Women&apos;s Hair Studios</option>
            <option value="unisex">Unisex Salons</option>
          </select>

          <select
            aria-label="Booking method filter"
            value={bookingType}
            onChange={(e) => setBookingType(e.target.value)}
            className="rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-xs font-medium text-[#20211F] focus:border-[#B69A70] focus:outline-none dark:border-[#32342E] dark:bg-[#181917] dark:text-[#F4F1EA]"
          >
            <option value="all">All Booking Methods</option>
            <option value="direct_web">Direct Website Booking</option>
            <option value="whatsapp">WhatsApp Booking</option>
            <option value="platform_marketplace">Online Booking Platforms</option>
          </select>

          <select
            aria-label="Price tier filter"
            value={priceTier}
            onChange={(e) => setPriceTier(e.target.value)}
            className="rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-xs font-medium text-[#20211F] focus:border-[#B69A70] focus:outline-none dark:border-[#32342E] dark:bg-[#181917] dark:text-[#F4F1EA]"
          >
            <option value="all">All PKR Tiers</option>
            <option value="budget">Budget (PKR 1,000+)</option>
            <option value="mid">Mid-Range (PKR 1,500–3,000)</option>
            <option value="luxury">Luxury Studios (PKR 3,000+)</option>
          </select>
        </div>

        {/* Specialty Chips */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5F5E57] dark:text-[#C2BEB4]">
            Specialties:
          </span>
          {SPECIALTY_CHIPS.map((chip) => {
            const active = specialty === chip;
            return (
              <button
                key={chip}
                type="button"
                onClick={() => setSpecialty(active ? "" : chip)}
                className={`rounded-full px-3 py-1 text-[11px] font-medium transition ${
                  active
                    ? "bg-[#737A66] text-white"
                    : "border border-[#E7E3DA] bg-[#FCFBF8] text-[#5F5E57] hover:border-[#737A66] dark:border-[#32342E] dark:bg-[#181917] dark:text-[#C2BEB4]"
                }`}
              >
                {chip}
              </button>
            );
          })}
          {(city !== "all" ||
            category !== "all" ||
            bookingType !== "all" ||
            priceTier !== "all" ||
            specialty ||
            search) && (
            <button
              type="button"
              onClick={() => {
                setCity("all");
                setCategory("all");
                setBookingType("all");
                setPriceTier("all");
                setSpecialty("");
                setSearch("");
              }}
              className="ml-auto text-xs font-semibold text-[#7A6136] underline underline-offset-2 dark:text-[#D7BE96]"
            >
              Reset Filters
            </button>
          )}
        </div>
      </section>

      {/* Results Header */}
      <div className="flex items-center justify-between text-xs text-[#5F5E57] dark:text-[#C2BEB4]">
        <span>
          Showing <strong className="text-[#20211F] dark:text-[#F4F1EA]">{salons.length}</strong>{" "}
          verified Pakistani salon{salons.length === 1 ? "" : "s"} &amp; booking options
        </span>
      </div>

      {/* Directory Grid */}
      {!directoryEnabled ? (
        <div className="rounded-3xl border border-[#E7E3DA] bg-white p-10 text-center dark:border-[#32342E] dark:bg-[#1E201D]">
          <Store className="mx-auto h-8 w-8 text-[#B69A70]" aria-hidden="true" />
          <h2 className="font-display mt-3 text-xl font-semibold text-[#20211F] dark:text-[#F4F1EA]">
            Salon Directory Temporarily Paused
          </h2>
          <p className="mt-1 text-xs text-[#5F5E57] dark:text-[#C2BEB4]">
            {disabledMessage || "Please check back shortly."}
          </p>
        </div>
      ) : loading ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3" aria-busy="true">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-64 animate-pulse rounded-3xl border border-[#E7E3DA] bg-white dark:border-[#32342E] dark:bg-[#1E201D]"
            />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          {error}
        </div>
      ) : salons.length === 0 ? (
        <div className="rounded-3xl border border-[#E7E3DA] bg-white p-10 text-center dark:border-[#32342E] dark:bg-[#1E201D]">
          <Building2 className="mx-auto h-8 w-8 text-[#B69A70]" aria-hidden="true" />
          <h2 className="font-display mt-3 text-xl font-semibold text-[#20211F] dark:text-[#F4F1EA]">
            No Salons Match Your Filter
          </h2>
          <p className="mt-1 text-xs text-[#5F5E57] dark:text-[#C2BEB4]">
            Try selecting &ldquo;All Pakistan&rdquo; or &ldquo;Nationwide&rdquo; booking platforms,
            or submit your favorite salon.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {salons.map((salon) => (
            <article
              key={salon.id}
              data-testid={`salon-card-${salon.slug}`}
              className="flex flex-col justify-between rounded-3xl border border-[#E7E3DA] bg-white p-5 shadow-xs transition hover:border-[#B69A70] dark:border-[#32342E] dark:bg-[#1E201D]"
            >
              <div>
                {/* Badges Row */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {salon.isVerified && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#737A66]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#3F4536] dark:bg-[#737A66]/30 dark:text-[#DCE3CF]">
                      <BadgeCheck className="h-3 w-3" aria-hidden="true" />
                      Verified
                    </span>
                  )}
                  {salon.bookingType === "platform_marketplace" && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#B69A70]/50 bg-[#B69A70]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#7A6136] dark:text-[#D7BE96]">
                      <Globe className="h-3 w-3" aria-hidden="true" />
                      Online Booking Platform
                    </span>
                  )}
                  <span className="rounded-full border border-[#E7E3DA] bg-[#FCFBF8] px-2.5 py-0.5 text-[10px] font-semibold capitalize text-[#5F5E57] dark:border-[#32342E] dark:bg-[#181917] dark:text-[#C2BEB4]">
                    {salon.category === "mens"
                      ? "Men's"
                      : salon.category === "womens"
                      ? "Women's"
                      : "Unisex"}
                  </span>
                </div>

                {/* Title & Location */}
                <h2 className="font-display mt-3 text-xl font-semibold text-[#20211F] dark:text-[#F4F1EA]">
                  {salon.name}
                </h2>
                <p className="mt-1 flex items-center gap-1 text-xs font-medium text-[#5F5E57] dark:text-[#C2BEB4]">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#B69A70]" aria-hidden="true" />
                  <span>
                    {salon.city} · {salon.area}
                  </span>
                </p>

                {salon.description && (
                  <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-[#5F5E57] dark:text-[#C2BEB4]">
                    {salon.description}
                  </p>
                )}

                {/* Specialties */}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {salon.specialties.slice(0, 4).map((sp) => (
                    <span
                      key={sp}
                      className="rounded-lg bg-[#F7F5F0] px-2 py-0.5 text-[10px] font-medium text-[#20211F] dark:bg-[#262823] dark:text-[#E8E4DA]"
                    >
                      {sp}
                    </span>
                  ))}
                </div>
              </div>

              {/* Footer: PKR Tier + Maps + Primary Booking CTA */}
              <div className="mt-5 space-y-3 border-t border-[#E7E3DA] pt-4 dark:border-[#32342E]">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-[#20211F] dark:text-[#F4F1EA]">
                    {PRICE_TIER_LABELS[salon.priceTier]}
                    {salon.startingPricePkr
                      ? ` · From PKR ${salon.startingPricePkr.toLocaleString()}`
                      : ""}
                  </span>
                  {salon.googleMapsUrl && (
                    <a
                      href={salon.googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#565C4B] underline underline-offset-2 hover:text-[#20211F] dark:text-[#D7BE96]"
                    >
                      Maps
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleBookOnline(salon)}
                  data-testid={`book-salon-${salon.slug}`}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#242521] px-4 py-2.5 text-xs font-semibold text-[#F7F5F0] transition hover:bg-[#32342E] dark:bg-[#D7BE96] dark:text-[#181917] dark:hover:bg-[#E4CFAF]"
                >
                  {salon.bookingType === "whatsapp" ? (
                    <>
                      <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      Book on WhatsApp With Blueprint
                    </>
                  ) : (
                    <>
                      <Scissors className="h-3.5 w-3.5" aria-hidden="true" />
                      {selectedCard ? "Book Online & Copy Blueprint" : "Book Online Now"}
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </>
                  )}
                </button>

                {salon.bookingType === "whatsapp" && salon.websiteUrl && (
                  <a
                    href={salon.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-center text-[11px] font-medium text-[#5F5E57] underline underline-offset-2 hover:text-[#20211F] dark:text-[#C2BEB4]"
                  >
                    Visit Official Website ({BOOKING_TYPE_LABELS[salon.bookingType]})
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* List Your Salon Modal */}
      {applyOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="list-salon-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#181917]/75 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#E7E3DA] bg-white p-6 shadow-2xl dark:border-[#32342E] dark:bg-[#1E201D]">
            <div className="flex items-center justify-between border-b border-[#E7E3DA] pb-3 dark:border-[#32342E]">
              <div>
                <h2
                  id="list-salon-modal-title"
                  className="font-display text-xl font-semibold text-[#20211F] dark:text-[#F4F1EA]"
                >
                  List Your Salon in Pakistan
                </h2>
                <p className="text-[11px] text-[#5F5E57] dark:text-[#C2BEB4]">
                  Submissions require Admin verification before appearing publicly.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setApplyOpen(false)}
                aria-label="Close salon application modal"
                className="rounded-full p-1.5 text-[#5F5E57] hover:bg-[#F7F5F0] dark:text-[#C2BEB4] dark:hover:bg-[#262823]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleApplySubmit} className="mt-4 space-y-3.5 text-xs">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block font-semibold text-[#20211F] dark:text-[#F4F1EA]">
                    Salon Name *
                  </label>
                  <input
                    required
                    value={formState.name}
                    onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                    placeholder="e.g., Studio Nine Lahore"
                    className="mt-1 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-[#20211F] dark:border-[#32342E] dark:bg-[#181917] dark:text-[#F4F1EA]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#20211F] dark:text-[#F4F1EA]">
                    City *
                  </label>
                  <select
                    value={formState.city}
                    onChange={(e) =>
                      setFormState({ ...formState, city: e.target.value as SalonCity })
                    }
                    className="mt-1 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-[#20211F] dark:border-[#32342E] dark:bg-[#181917] dark:text-[#F4F1EA]"
                  >
                    {SALON_CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block font-semibold text-[#20211F] dark:text-[#F4F1EA]">
                    Area / Neighborhood *
                  </label>
                  <input
                    required
                    value={formState.area}
                    onChange={(e) => setFormState({ ...formState, area: e.target.value })}
                    placeholder="e.g., DHA Phase 6 / F-7 Markaz"
                    className="mt-1 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-[#20211F] dark:border-[#32342E] dark:bg-[#181917] dark:text-[#F4F1EA]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#20211F] dark:text-[#F4F1EA]">
                    Category *
                  </label>
                  <select
                    value={formState.category}
                    onChange={(e) =>
                      setFormState({ ...formState, category: e.target.value as SalonCategory })
                    }
                    className="mt-1 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-[#20211F] dark:border-[#32342E] dark:bg-[#181917] dark:text-[#F4F1EA]"
                  >
                    <option value="mens">Men&apos;s</option>
                    <option value="womens">Women&apos;s</option>
                    <option value="unisex">Unisex</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#20211F] dark:text-[#F4F1EA]">
                  Street Address *
                </label>
                <input
                  required
                  value={formState.address}
                  onChange={(e) => setFormState({ ...formState, address: e.target.value })}
                  placeholder="Full commercial address"
                  className="mt-1 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-[#20211F] dark:border-[#32342E] dark:bg-[#181917] dark:text-[#F4F1EA]"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block font-semibold text-[#20211F] dark:text-[#F4F1EA]">
                    Booking Method *
                  </label>
                  <select
                    value={formState.bookingType}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        bookingType: e.target.value as SalonBookingType,
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-[#20211F] dark:border-[#32342E] dark:bg-[#181917] dark:text-[#F4F1EA]"
                  >
                    <option value="direct_web">Direct Website</option>
                    <option value="whatsapp">WhatsApp Booking</option>
                    <option value="platform_marketplace">Booking Platform</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#20211F] dark:text-[#F4F1EA]">
                    Price Tier (PKR)
                  </label>
                  <select
                    value={formState.priceTier}
                    onChange={(e) =>
                      setFormState({ ...formState, priceTier: e.target.value as SalonPriceTier })
                    }
                    className="mt-1 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-[#20211F] dark:border-[#32342E] dark:bg-[#181917] dark:text-[#F4F1EA]"
                  >
                    <option value="budget">Budget</option>
                    <option value="mid">Mid-Range</option>
                    <option value="luxury">Luxury</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#20211F] dark:text-[#F4F1EA]">
                  Official Booking URL (https://) *
                </label>
                <input
                  required
                  type="url"
                  value={formState.bookingUrl}
                  onChange={(e) => setFormState({ ...formState, bookingUrl: e.target.value })}
                  placeholder="https://yoursalon.pk/book"
                  className="mt-1 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-[#20211F] dark:border-[#32342E] dark:bg-[#181917] dark:text-[#F4F1EA]"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block font-semibold text-[#20211F] dark:text-[#F4F1EA]">
                    WhatsApp (Optional, +92...)
                  </label>
                  <input
                    value={formState.whatsappNumber}
                    onChange={(e) => setFormState({ ...formState, whatsappNumber: e.target.value })}
                    placeholder="+923001234567"
                    className="mt-1 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-[#20211F] dark:border-[#32342E] dark:bg-[#181917] dark:text-[#F4F1EA]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#20211F] dark:text-[#F4F1EA]">
                    Contact Email (Optional)
                  </label>
                  <input
                    type="email"
                    value={formState.submittedByEmail}
                    onChange={(e) =>
                      setFormState({ ...formState, submittedByEmail: e.target.value })
                    }
                    placeholder="owner@yoursalon.pk"
                    className="mt-1 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-[#20211F] dark:border-[#32342E] dark:bg-[#181917] dark:text-[#F4F1EA]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#20211F] dark:text-[#F4F1EA]">
                  Specialties (comma-separated) *
                </label>
                <input
                  required
                  value={formState.specialties}
                  onChange={(e) => setFormState({ ...formState, specialties: e.target.value })}
                  placeholder="Fade & Taper, Beard Sculpting, Keratin & Color"
                  className="mt-1 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3 py-2 text-[#20211F] dark:border-[#32342E] dark:bg-[#181917] dark:text-[#F4F1EA]"
                />
              </div>

              {applyError && (
                <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-red-700">
                  {applyError}
                </p>
              )}
              {applySuccess && (
                <p role="status" className="rounded-xl border border-[#737A66]/40 bg-[#737A66]/15 px-3 py-2 text-[#20211F] dark:text-[#F4F1EA]">
                  {applySuccess}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setApplyOpen(false)}
                  className="rounded-xl border border-[#E7E3DA] px-4 py-2 font-semibold text-[#20211F] dark:border-[#32342E] dark:text-[#F4F1EA]"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={applySubmitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#242521] px-5 py-2 font-semibold text-[#F7F5F0] hover:bg-[#32342E] disabled:opacity-60 dark:bg-[#D7BE96] dark:text-[#181917]"
                >
                  {applySubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                  Submit for Verification
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );

  if (authStatus === "authenticated") {
    return <AppShell>{content}</AppShell>;
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F5F0] text-[#20211F] dark:bg-[#121311] dark:text-[#F4F1EA]">
      <PublicHeader />
      <main className="flex-1">{content}</main>
      <PublicFooter />
    </div>
  );
}
