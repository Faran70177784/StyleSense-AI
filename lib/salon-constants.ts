export const SALON_CITIES = [
  "Lahore",
  "Islamabad",
  "Rawalpindi",
  "Karachi",
  "Faisalabad",
  "Multan",
  "Nationwide",
] as const;

export type SalonCity = (typeof SALON_CITIES)[number];
export type SalonCategory = "mens" | "womens" | "unisex";
export type SalonBookingType = "direct_web" | "whatsapp" | "platform_marketplace";
export type SalonPriceTier = "budget" | "mid" | "luxury";
export type SalonStatus = "approved" | "pending" | "archived";
