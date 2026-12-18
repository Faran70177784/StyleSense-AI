import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface IUserPreference extends Document {
  userId: Types.ObjectId;
  groomingCategory: "men_hair_beard" | "women_hair";
  genderFocus?: "mens" | "womens" | "all";
  preferredLength?: "short" | "medium" | "long" | "open";
  hairTexture?: "straight" | "wavy" | "curly" | "coily" | "unknown";
  hairDensity?: "thin" | "medium" | "thick" | "unknown";
  maintenanceLevel: "low" | "medium" | "high";
  styleVibe: "classic" | "modern" | "casual" | "bold" | "professional";
  beardPreference: "none" | "stubble" | "short" | "medium" | "full" | "open";
  desiredOutcome?: string;
  onboardingCompleted: boolean;
  preferredLanguage: string;
  updatedAt: Date;
}

const UserPreferenceSchema = new Schema<IUserPreference>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    groomingCategory: {
      type: String,
      enum: ["men_hair_beard", "women_hair"],
      default: "men_hair_beard",
    },
    genderFocus: {
      type: String,
      enum: ["mens", "womens", "all"],
    },
    preferredLength: {
      type: String,
      enum: ["short", "medium", "long", "open"],
      default: "open",
    },
    hairTexture: {
      type: String,
      enum: ["straight", "wavy", "curly", "coily", "unknown"],
      default: "unknown",
    },
    hairDensity: {
      type: String,
      enum: ["thin", "medium", "thick", "unknown"],
      default: "unknown",
    },
    maintenanceLevel: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "medium",
    },
    styleVibe: {
      type: String,
      enum: ["classic", "modern", "casual", "bold", "professional"],
      default: "modern",
    },
    beardPreference: {
      type: String,
      enum: ["none", "stubble", "short", "medium", "full", "open"],
      default: "open",
    },
    desiredOutcome: { type: String, trim: true, maxlength: 200 },
    onboardingCompleted: { type: Boolean, default: false },
    preferredLanguage: { type: String, default: "en" },
  },
  { timestamps: true }
);

export const UserPreference: Model<IUserPreference> =
  (mongoose.models.UserPreference as Model<IUserPreference>) ||
  mongoose.model<IUserPreference>("UserPreference", UserPreferenceSchema);
