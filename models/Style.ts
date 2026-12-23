import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IBarberSpec {
  topStyle: string;
  topLength: string;
  sideStyle: string;
  fadeType: string;
  backStyle: string;
  beardDetails?: string;
  stylingInstructions: string;
}

export interface IStyle extends Document {
  slug: string;
  name: string;
  category: "men_hair" | "women_hair" | "beard";
  description: string;
  referenceImageUrl: string;
  suitableFaceShapes: string[];
  suitableTextures: string[];
  suitableLengths: string[];
  suitableDensities: string[];
  maintenanceLevel: "low" | "medium" | "high";
  stylingDifficulty?: "easy" | "moderate" | "advanced";
  groomingFrequency?: string;
  potentialLimitations?: string;
  styleVibes: string[];
  pairedBeardSlugs: string[];
  inpaintingPromptHint: string;
  isActive?: boolean;
  barberSpec: IBarberSpec;
}

const StyleSchema = new Schema<IStyle>(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, enum: ["men_hair", "women_hair", "beard"], required: true },
    description: { type: String, required: true },
    referenceImageUrl: { type: String, required: true },
    suitableFaceShapes: [{ type: String }],
    suitableTextures: [{ type: String }],
    suitableLengths: [{ type: String }],
    suitableDensities: [{ type: String }],
    maintenanceLevel: { type: String, enum: ["low", "medium", "high"], required: true },
    stylingDifficulty: {
      type: String,
      enum: ["easy", "moderate", "advanced"],
      default: "moderate",
    },
    groomingFrequency: { type: String, trim: true },
    potentialLimitations: { type: String, trim: true },
    styleVibes: [{ type: String }],
    pairedBeardSlugs: [{ type: String }],
    inpaintingPromptHint: { type: String, required: true },
    isActive: { type: Boolean, default: true },
    barberSpec: {
      topStyle: { type: String, required: true },
      topLength: { type: String, required: true },
      sideStyle: { type: String, required: true },
      fadeType: { type: String, required: true },
      backStyle: { type: String, required: true },
      beardDetails: { type: String },
      stylingInstructions: { type: String, required: true },
    },
  },
  { timestamps: true }
);

StyleSchema.index({ category: 1, maintenanceLevel: 1 });

export const Style: Model<IStyle> =
  (mongoose.models.Style as Model<IStyle>) || mongoose.model<IStyle>("Style", StyleSchema);
