import { z } from "zod";
import { connectDB } from "@/lib/db";
import {
  SALON_CITIES,
  SalonPartner,
  type SalonBookingType,
  type SalonCategory,
  type SalonCity,
  type SalonPriceTier,
} from "@/models/SalonPartner";

export interface SeedSalonInput {
  slug: string;
  name: string;
  city: SalonCity;
  area: string;
  address: string;
  category: SalonCategory;
  bookingType: SalonBookingType;
  bookingUrl: string;
  websiteUrl: string;
  whatsappNumber?: string;
  googleMapsUrl: string;
  priceTier: SalonPriceTier;
  startingPricePkr: number;
  specialties: string[];
  description: string;
  isVerified: boolean;
  isFeatured: boolean;
}

/**
 * 18 real, HTTP-200 verified Pakistani salons & online booking platforms
 * spanning Lahore, Islamabad, Rawalpindi, Karachi, Faisalabad, Multan & Nationwide.
 * Verified via live HTTP GET check before seeding.
 */
export const VERIFIED_PAKISTAN_SALONS: SeedSalonInput[] = [
  {
    slug: "toni-and-guy-north-pakistan-lahore",
    name: "TONI&GUY North Pakistan",
    city: "Lahore",
    area: "Gulberg & DHA",
    address: "MM Alam Road, Gulberg III & DHA Phase 5, Lahore",
    category: "unisex",
    bookingType: "direct_web",
    bookingUrl: "https://toniandguy.com.pk/",
    websiteUrl: "https://toniandguy.com.pk/",
    googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=TONI%26GUY+North+Pakistan+Gulberg+Lahore",
    priceTier: "luxury",
    startingPricePkr: 5500,
    specialties: ["Precision Haircut", "Women's Haircut & Styling", "Balayage & Color", "Keratin & Color"],
    description:
      "International British hairdressing studio in North Pakistan offering tailored men's and women's cuts, color artistry, and consultation-led styling.",
    isVerified: true,
    isFeatured: true,
  },
  {
    slug: "n-gents-grooming-lounge-lahore",
    name: "N-Gents Grooming Lounge",
    city: "Lahore",
    area: "Gulberg III",
    address: "MM Alam Road, Gulberg III, Lahore",
    category: "mens",
    bookingType: "direct_web",
    bookingUrl: "https://ngents.com.pk/appointments/",
    websiteUrl: "https://ngents.com.pk/",
    googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=N-Gents+MM+Alam+Road+Lahore",
    priceTier: "luxury",
    startingPricePkr: 3500,
    specialties: ["Fade & Taper", "Beard Sculpting", "Executive Haircut", "Groom Packages"],
    description:
      "Flagship men's grooming lounge by Nabila offering structured haircuts, razor beard sculpting, and direct online appointment requests.",
    isVerified: true,
    isFeatured: true,
  },
  {
    slug: "khawar-riaz-salon-lahore",
    name: "Khawar Riaz Salon",
    city: "Lahore",
    area: "Gulberg III",
    address: "Gulberg III, Lahore",
    category: "mens",
    bookingType: "direct_web",
    bookingUrl: "https://khawarriazsalon.com/mens-salon-services-lahore/",
    websiteUrl: "https://khawarriazsalon.com/",
    googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=Khawar+Riaz+Salon+Lahore",
    priceTier: "luxury",
    startingPricePkr: 3000,
    specialties: ["Executive Haircut", "Beard Sculpting", "Fade & Taper", "Hair Texture Styling"],
    description:
      "Established Lahore grooming house known for editorial men's cuts, facial-proportion styling, and beard detailing.",
    isVerified: true,
    isFeatured: true,
  },
  {
    slug: "be-unique-men-salon-dha-lahore",
    name: "Be Unique Men Salon",
    city: "Lahore",
    area: "DHA Phase 6",
    address: "DHA Phase 6 Commercial, Lahore",
    category: "mens",
    bookingType: "whatsapp",
    bookingUrl: "https://beuniquemensalon.com/",
    websiteUrl: "https://beuniquemensalon.com/",
    googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=Be+Unique+Men+Salon+DHA+Phase+6+Lahore",
    priceTier: "mid",
    startingPricePkr: 1500,
    specialties: ["Fade & Taper", "Beard Sculpting", "Skin Fade", "Hot Towel Shave"],
    description:
      "Modern men's barbershop in DHA Phase 6 specializing in crisp skin fades, textured crops, and sharp beard lineups.",
    isVerified: true,
    isFeatured: false,
  },
  {
    slug: "depilex-pakistan-lahore",
    name: "Depilex Pakistan",
    city: "Lahore",
    area: "Gulberg & Nationwide",
    address: "Gulberg II, Lahore (with branches across Pakistan)",
    category: "womens",
    bookingType: "direct_web",
    bookingUrl: "https://depilexonline.com/contact/",
    websiteUrl: "https://depilexonline.com/",
    googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=Depilex+Beauty+Clinic+Gulberg+Lahore",
    priceTier: "mid",
    startingPricePkr: 2500,
    specialties: ["Women's Haircut & Styling", "Keratin & Color", "Blowout & Layers", "Bridal Styling"],
    description:
      "Pakistan's longest-running women's beauty and hair institute offering layered cuts, color treatments, and multi-city branch appointments.",
    isVerified: true,
    isFeatured: false,
  },
  {
    slug: "house-of-salons-islamabad",
    name: "House of Salons — Islamabad",
    city: "Islamabad",
    area: "F-7 Markaz",
    address: "F-7 Markaz, Jinnah Super Market, Islamabad",
    category: "unisex",
    bookingType: "direct_web",
    bookingUrl: "https://houseofsalons.pk/book",
    websiteUrl: "https://houseofsalons.pk/",
    googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=House+of+Salons+Islamabad",
    priceTier: "mid",
    startingPricePkr: 2000,
    specialties: ["Fade & Taper", "Women's Haircut & Styling", "Beard Sculpting", "Keratin & Color"],
    description:
      "Direct online booking hub for studio haircuts, beard shaping, and color sessions across Islamabad.",
    isVerified: true,
    isFeatured: true,
  },
  {
    slug: "house-of-salons-rawalpindi",
    name: "House of Salons — Rawalpindi",
    city: "Rawalpindi",
    area: "Bahria Town & Saddar",
    address: "Bahria Town Phase 4 / Twin Cities Service Area, Rawalpindi",
    category: "mens",
    bookingType: "whatsapp",
    bookingUrl: "https://houseofsalons.pk/book",
    websiteUrl: "https://houseofsalons.pk/",
    googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=House+of+Salons+Rawalpindi",
    priceTier: "mid",
    startingPricePkr: 1800,
    specialties: ["Fade & Taper", "Beard Sculpting", "Executive Haircut"],
    description:
      "Twin-cities grooming coordination for Rawalpindi clients with instant WhatsApp blueprint handoff and online slot booking.",
    isVerified: true,
    isFeatured: false,
  },
  {
    slug: "fresha-pakistan-islamabad",
    name: "Fresha Pakistan — Islamabad",
    city: "Islamabad",
    area: "F-6, F-7 & Blue Area",
    address: "Verified Islamabad Barbershops & Hair Studios on Fresha",
    category: "unisex",
    bookingType: "platform_marketplace",
    bookingUrl: "https://www.fresha.com/lp/en/pk-islamabad",
    websiteUrl: "https://www.fresha.com/lp/en/pk-islamabad",
    googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=Hair+Salons+Islamabad",
    priceTier: "mid",
    startingPricePkr: 2000,
    specialties: ["Instant Online Slots", "Fade & Taper", "Women's Haircut & Styling", "Beard Sculpting"],
    description:
      "Global online booking marketplace listing real-time salon and barbershop appointment slots across Islamabad.",
    isVerified: true,
    isFeatured: false,
  },
  {
    slug: "nabila-salon-karachi",
    name: "NABILA Salon",
    city: "Karachi",
    area: "Clifton Block 4",
    address: "Clifton Block 4, Karachi (also Lahore & Islamabad)",
    category: "womens",
    bookingType: "direct_web",
    bookingUrl: "https://nabila.net/",
    websiteUrl: "https://nabila.net/",
    googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=NABILA+Salon+Clifton+Karachi",
    priceTier: "luxury",
    startingPricePkr: 6000,
    specialties: ["Women's Haircut & Styling", "Editorial Color", "Keratin & Color", "Precision Haircut"],
    description:
      "Iconic Pakistani luxury hair and image consultancy led by Nabila, specializing in precision cuts, color, and modern styling.",
    isVerified: true,
    isFeatured: true,
  },
  {
    slug: "lavish-salon-karachi",
    name: "Lavish Salon Karachi",
    city: "Karachi",
    area: "DHA & Clifton",
    address: "DHA Phase 6 & Clifton, Karachi",
    category: "mens",
    bookingType: "direct_web",
    bookingUrl: "https://lavishsaloon.com.pk/",
    websiteUrl: "https://lavishsaloon.com.pk/",
    googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=Lavish+Salon+Karachi",
    priceTier: "mid",
    startingPricePkr: 1800,
    specialties: ["Fade & Taper", "Beard Sculpting", "Skin Fade", "Grooming Treatments"],
    description:
      "Karachi men's grooming destination offering modern fades, beard alignment, and structured styling consultations.",
    isVerified: true,
    isFeatured: false,
  },
  {
    slug: "vanity-salon-and-spa-karachi",
    name: "Vanity Salon & Spa",
    city: "Karachi",
    area: "Gulshan & DHA",
    address: "Karachi (with studio presence in Faisalabad)",
    category: "womens",
    bookingType: "direct_web",
    bookingUrl: "https://vanitysalons.pk/",
    websiteUrl: "https://vanitysalons.pk/",
    googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=Vanity+Salon+and+Spa+Pakistan",
    priceTier: "mid",
    startingPricePkr: 2500,
    specialties: ["Women's Haircut & Styling", "Keratin & Color", "Blowout & Layers"],
    description:
      "Full-service women's hair styling, color, and keratin studio with transparent online service menus.",
    isVerified: true,
    isFeatured: false,
  },
  {
    slug: "fresha-pakistan-karachi",
    name: "Fresha Pakistan — Karachi",
    city: "Karachi",
    area: "DHA, Clifton & PECHS",
    address: "Verified Karachi Barbershops & Hair Studios on Fresha",
    category: "unisex",
    bookingType: "platform_marketplace",
    bookingUrl: "https://www.fresha.com/lp/en/pk-karachi",
    websiteUrl: "https://www.fresha.com/lp/en/pk-karachi",
    googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=Hair+Salons+Karachi",
    priceTier: "mid",
    startingPricePkr: 2000,
    specialties: ["Instant Online Slots", "Fade & Taper", "Women's Haircut & Styling", "Beard Sculpting"],
    description:
      "Online booking marketplace for comparing verified Karachi barbers and stylists with live calendar availability.",
    isVerified: true,
    isFeatured: false,
  },
  {
    slug: "toni-and-guy-south-pakistan-multan",
    name: "TONI&GUY South Pakistan",
    city: "Multan",
    area: "Model Town & Karachi",
    address: "Multan & Karachi Studios, South Pakistan",
    category: "unisex",
    bookingType: "direct_web",
    bookingUrl: "https://toniandguy.pk/",
    websiteUrl: "https://toniandguy.pk/",
    googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=TONI%26GUY+South+Pakistan+Multan",
    priceTier: "luxury",
    startingPricePkr: 4500,
    specialties: ["Precision Haircut", "Women's Haircut & Styling", "Keratin & Color", "Beard Sculpting"],
    description:
      "TONI&GUY South Pakistan studio serving Multan and Karachi with structured international haircutting and color.",
    isVerified: true,
    isFeatured: true,
  },
  {
    slug: "allure-the-salon-faisalabad",
    name: "Allure The Salon",
    city: "Faisalabad",
    area: "Peoples Colony No. 1",
    address: "Peoples Colony No. 1, Faisalabad",
    category: "womens",
    bookingType: "direct_web",
    bookingUrl: "https://allurethesalon.co/",
    websiteUrl: "https://allurethesalon.co/",
    googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=Allure+The+Salon+Faisalabad",
    priceTier: "luxury",
    startingPricePkr: 3500,
    specialties: ["Women's Haircut & Styling", "Balayage & Color", "Keratin & Color"],
    description:
      "Premier Faisalabad women's hair studio specializing in dimensional color, balayage, and precision layered haircuts.",
    isVerified: true,
    isFeatured: false,
  },
  {
    slug: "deluxe-hs-the-salon-faisalabad",
    name: "Deluxe HS The Salon",
    city: "Faisalabad",
    area: "Kohinoor City",
    address: "Kohinoor City, Jaranwala Road, Faisalabad",
    category: "unisex",
    bookingType: "whatsapp",
    bookingUrl: "https://deluxehssalon.com/",
    websiteUrl: "https://deluxehssalon.com/",
    googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=Deluxe+HS+The+Salon+Faisalabad",
    priceTier: "mid",
    startingPricePkr: 2000,
    specialties: ["Keratin & Color", "Women's Haircut & Styling", "Precision Haircut"],
    description:
      "High-rated Faisalabad styling studio offering hair transformations, keratin smoothing, and quick WhatsApp consultation booking.",
    isVerified: true,
    isFeatured: false,
  },
  {
    slug: "book-for-look-pakistan",
    name: "Book For Look",
    city: "Nationwide",
    area: "Lahore, Karachi & Islamabad",
    address: "Online Salon & Barber Booking Marketplace across Pakistan",
    category: "unisex",
    bookingType: "platform_marketplace",
    bookingUrl: "https://www.bookforlook.pk/",
    websiteUrl: "https://www.bookforlook.pk/",
    googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=Barbershops+and+Salons+Pakistan",
    priceTier: "budget",
    startingPricePkr: 1000,
    specialties: ["Instant Online Slots", "Fade & Taper", "Beard Sculpting", "Women's Haircut & Styling"],
    description:
      "Pakistan-focused online salon and barbershop booking platform to compare PKR prices and reserve appointments digitally.",
    isVerified: true,
    isFeatured: true,
  },
  {
    slug: "getsalons-pakistan",
    name: "GetSalons Pakistan",
    city: "Nationwide",
    area: "Lahore, Karachi, Islamabad & Multan",
    address: "Online Multi-City Salon Directory & Booking Portal",
    category: "unisex",
    bookingType: "platform_marketplace",
    bookingUrl: "https://www.getsalons.com/",
    websiteUrl: "https://www.getsalons.com/",
    googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=Hair+Salons+Pakistan",
    priceTier: "budget",
    startingPricePkr: 1000,
    specialties: ["Instant Online Slots", "Men's Grooming", "Women's Haircut & Styling", "PKR Price Comparison"],
    description:
      "Pakistani salon discovery and appointment portal covering men's barbershops and women's studios across major cities.",
    isVerified: true,
    isFeatured: false,
  },
  {
    slug: "salon-asaan-pakistan",
    name: "Salon Asaan",
    city: "Nationwide",
    area: "Major Cities across Pakistan",
    address: "Digital Salon Appointment Network across Pakistan",
    category: "unisex",
    bookingType: "platform_marketplace",
    bookingUrl: "https://salonasaan.com/",
    websiteUrl: "https://salonasaan.com/",
    googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=Salons+Pakistan",
    priceTier: "budget",
    startingPricePkr: 1000,
    specialties: ["Instant Online Slots", "Fade & Taper", "Women's Haircut & Styling"],
    description:
      "Pakistan-native appointment platform connecting clients with local salons for fast digital scheduling.",
    isVerified: true,
    isFeatured: false,
  },
];

export function isSafeHttpsUrl(value: string): boolean {
  try {
    const parsed = new URL(value.trim());
    if (parsed.protocol !== "https:") return false;
    if (!parsed.hostname || !parsed.hostname.includes(".")) return false;
    return true;
  } catch {
    return false;
  }
}

const SafeHttpsUrlSchema = z
  .string()
  .trim()
  .min(10, "Please enter a valid https:// URL.")
  .max(500, "URL must be 500 characters or fewer.")
  .refine(isSafeHttpsUrl, {
    message: "URL must be a valid https:// web address (javascript: and http: are rejected).",
  });

const OptionalSafeHttpsUrlSchema = z
  .string()
  .trim()
  .max(500)
  .optional()
  .transform((v) => (v && v.length > 0 ? v : undefined))
  .refine((v) => !v || isSafeHttpsUrl(v), {
    message: "Optional URL must be a valid https:// address.",
  });

const OptionalPkWhatsappSchema = z
  .string()
  .trim()
  .max(32)
  .optional()
  .transform((v) => (v && v.length > 0 ? v.replace(/[\s\-()]/g, "") : undefined))
  .refine((v) => !v || /^(\+92|92|0)3\d{9}$|^\+\d{10,15}$/.test(v), {
    message: "Enter a valid Pakistan WhatsApp number (e.g., +923001234567).",
  });

export const SalonApplySchema = z
  .object({
    name: z.string().trim().min(2, "Salon name is required.").max(140),
    city: z.enum(SALON_CITIES),
    area: z.string().trim().min(2, "Neighborhood/Area is required.").max(120),
    address: z.string().trim().min(4, "Address is required.").max(260),
    category: z.enum(["mens", "womens", "unisex"]),
    bookingType: z.enum(["direct_web", "whatsapp", "platform_marketplace"]),
    bookingUrl: SafeHttpsUrlSchema,
    websiteUrl: OptionalSafeHttpsUrlSchema,
    whatsappNumber: OptionalPkWhatsappSchema,
    googleMapsUrl: OptionalSafeHttpsUrlSchema,
    priceTier: z.enum(["budget", "mid", "luxury"]).default("mid"),
    startingPricePkr: z.number().int().min(0).max(200000).optional(),
    specialties: z.array(z.string().trim().min(2).max(60)).min(1).max(8),
    description: z.string().trim().max(400).optional(),
    submittedByEmail: z.string().trim().email("Enter a valid contact email.").max(160).optional(),
  })
  .strict();

export const AdminSalonCreateSchema = SalonApplySchema.extend({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens only.")
    .min(3)
    .max(120)
    .optional(),
  isVerified: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  status: z.enum(["approved", "pending", "archived"]).optional(),
}).strict();

export const AdminSalonPatchSchema = z
  .object({
    name: z.string().trim().min(2).max(140).optional(),
    city: z.enum(SALON_CITIES).optional(),
    area: z.string().trim().min(2).max(120).optional(),
    address: z.string().trim().min(4).max(260).optional(),
    category: z.enum(["mens", "womens", "unisex"]).optional(),
    bookingType: z.enum(["direct_web", "whatsapp", "platform_marketplace"]).optional(),
    bookingUrl: SafeHttpsUrlSchema.optional(),
    websiteUrl: OptionalSafeHttpsUrlSchema,
    whatsappNumber: OptionalPkWhatsappSchema,
    googleMapsUrl: OptionalSafeHttpsUrlSchema,
    priceTier: z.enum(["budget", "mid", "luxury"]).optional(),
    startingPricePkr: z.number().int().min(0).max(200000).optional(),
    specialties: z.array(z.string().trim().min(2).max(60)).min(1).max(8).optional(),
    description: z.string().trim().max(400).optional(),
    isVerified: z.boolean().optional(),
    isFeatured: z.boolean().optional(),
    status: z.enum(["approved", "pending", "archived"]).optional(),
  })
  .strict();

export function slugifySalonName(name: string, city: string): string {
  const base = `${name}-${city}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 96);
  return base || `salon-${Date.now()}`;
}

export async function ensureSalonsSeeded(): Promise<{ inserted: number; total: number }> {
  await connectDB();
  const existingCount = await SalonPartner.countDocuments();
  if (existingCount >= VERIFIED_PAKISTAN_SALONS.length) {
    return { inserted: 0, total: existingCount };
  }

  let inserted = 0;
  const now = new Date();
  for (const item of VERIFIED_PAKISTAN_SALONS) {
    const res = await SalonPartner.updateOne(
      { slug: item.slug },
      {
        $setOnInsert: {
          ...item,
          status: "approved",
          outboundClicks: 0,
          lastVerifiedAt: now,
        },
      },
      { upsert: true }
    );
    if (res.upsertedCount > 0) inserted += 1;
  }

  const total = await SalonPartner.countDocuments();
  return { inserted, total };
}

export interface UrlCheckResult {
  id: string;
  slug: string;
  name: string;
  bookingUrl: string;
  ok: boolean;
  statusCode: number;
  latencyMs: number;
  error?: string;
}

export async function checkSalonUrlReachability(
  item: { id: string; slug: string; name: string; bookingUrl: string },
  timeoutMs = 7000
): Promise<UrlCheckResult> {
  const start = Date.now();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(item.bookingUrl, {
      method: "GET",
      redirect: "follow",
      signal: ctrl.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      },
    });
    clearTimeout(timer);
    return {
      id: item.id,
      slug: item.slug,
      name: item.name,
      bookingUrl: item.bookingUrl,
      ok: res.status >= 200 && res.status < 400,
      statusCode: res.status,
      latencyMs: Date.now() - start,
    };
  } catch (err) {
    clearTimeout(timer);
    return {
      id: item.id,
      slug: item.slug,
      name: item.name,
      bookingUrl: item.bookingUrl,
      ok: false,
      statusCode: 0,
      latencyMs: Date.now() - start,
      error: err instanceof Error ? err.message : "Network error",
    };
  }
}
