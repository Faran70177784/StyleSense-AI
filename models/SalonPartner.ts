import mongoose, { Schema, type Document, type Model } from "mongoose";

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

export interface ISalonPartner extends Document {
  slug: string;
  name: string;
  city: SalonCity;
  area: string;
  address: string;
  category: SalonCategory;
  bookingType: SalonBookingType;
  bookingUrl: string;
  websiteUrl?: string;
  whatsappNumber?: string;
  googleMapsUrl?: string;
  priceTier: SalonPriceTier;
  startingPricePkr?: number;
  specialties: string[];
  description?: string;
  isVerified: boolean;
  isFeatured: boolean;
  status: SalonStatus;
  outboundClicks: number;
  lastVerifiedAt?: Date;
  submittedByEmail?: string;
  createdAt: Date;
  updatedAt: Date;
}

const SalonPartnerSchema = new Schema<ISalonPartner>(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      maxlength: 120,
    },
    name: { type: String, required: true, trim: true, maxlength: 140 },
    city: {
      type: String,
      enum: SALON_CITIES,
      required: true,
    },
    area: { type: String, required: true, trim: true, maxlength: 120 },
    address: { type: String, required: true, trim: true, maxlength: 260 },
    category: {
      type: String,
      enum: ["mens", "womens", "unisex"],
      required: true,
    },
    bookingType: {
      type: String,
      enum: ["direct_web", "whatsapp", "platform_marketplace"],
      required: true,
    },
    bookingUrl: { type: String, required: true, trim: true, maxlength: 500 },
    websiteUrl: { type: String, trim: true, maxlength: 500 },
    whatsappNumber: { type: String, trim: true, maxlength: 32 },
    googleMapsUrl: { type: String, trim: true, maxlength: 500 },
    priceTier: {
      type: String,
      enum: ["budget", "mid", "luxury"],
      required: true,
      default: "mid",
    },
    startingPricePkr: { type: Number, min: 0, max: 200000 },
    specialties: {
      type: [String],
      default: [],
    },
    description: { type: String, trim: true, maxlength: 400 },
    isVerified: { type: Boolean, default: false },
    isFeatured: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ["approved", "pending", "archived"],
      default: "approved",
    },
    outboundClicks: { type: Number, default: 0, min: 0 },
    lastVerifiedAt: { type: Date },
    submittedByEmail: { type: String, trim: true, lowercase: true, maxlength: 160 },
  },
  { timestamps: true }
);

SalonPartnerSchema.index({ city: 1, category: 1, status: 1 });
SalonPartnerSchema.index({ status: 1, isFeatured: -1, outboundClicks: -1 });

export const SalonPartner: Model<ISalonPartner> =
  (mongoose.models.SalonPartner as Model<ISalonPartner>) ||
  mongoose.model<ISalonPartner>("SalonPartner", SalonPartnerSchema);
