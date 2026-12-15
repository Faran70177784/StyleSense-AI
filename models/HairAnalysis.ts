import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export type NullableHairTexture = "straight" | "wavy" | "curly" | "coily" | "unknown";
export type NullableHairLength = "short" | "medium" | "long" | "unknown";
export type NullableHairDensity = "thin" | "medium" | "thick" | "unknown";
export type NullableBeardPresence = "yes" | "no" | "unknown";
export type NullableBeardLength = "none" | "stubble" | "short" | "medium" | "full" | "unknown";
export type NullableBeardCoverage = "none" | "patchy" | "moderate" | "full" | "unknown";

export interface IHairAttributes {
  hairTexture: NullableHairTexture;
  hairLength: NullableHairLength;
  hairDensity: NullableHairDensity;
  currentColor?: string;
  beardPresence: boolean | "unknown";
  beardLength: NullableBeardLength;
  beardCoverage?: NullableBeardCoverage;
  confidence: number;
  uncertaintyNote?: string;
}

export interface ICVHairObservations {
  hairMaskCoverageRatio: number;
  hairRegionDetected: boolean;
  beardDetectedByVision: false;
  note: string;
}

export interface IHairAnalysis extends Document {
  userId: Types.ObjectId;
  sessionId: Types.ObjectId;
  segmentationCoverage: number;
  cvObservations: ICVHairObservations;
  userProvidedPreferences: {
    hairTexture: NullableHairTexture;
    preferredLength: NullableHairLength | "open";
    hairDensity: NullableHairDensity;
    beardPreference: string;
  };
  /** Kept for backwards compatibility; never fabricates unknown traits or beard detection */
  aiEstimates: IHairAttributes;
  userConfirmed?: Partial<IHairAttributes>;
  wasCorrectedByUser: boolean;
  modelVersion: string;
  createdAt: Date;
}

const HairAnalysisSchema = new Schema<IHairAnalysis>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    sessionId: { type: Schema.Types.ObjectId, ref: "AnalysisSession", required: true, unique: true },
    segmentationCoverage: { type: Number, default: 0 },
    cvObservations: {
      hairMaskCoverageRatio: { type: Number, default: 0 },
      hairRegionDetected: { type: Boolean, default: false },
      beardDetectedByVision: { type: Boolean, default: false },
      note: { type: String, default: "" },
    },
    userProvidedPreferences: {
      hairTexture: {
        type: String,
        enum: ["straight", "wavy", "curly", "coily", "unknown"],
        default: "unknown",
      },
      preferredLength: {
        type: String,
        enum: ["short", "medium", "long", "open", "unknown"],
        default: "unknown",
      },
      hairDensity: {
        type: String,
        enum: ["thin", "medium", "thick", "unknown"],
        default: "unknown",
      },
      beardPreference: { type: String, default: "open" },
    },
    aiEstimates: {
      hairTexture: {
        type: String,
        enum: ["straight", "wavy", "curly", "coily", "unknown"],
        required: true,
        default: "unknown",
      },
      hairLength: {
        type: String,
        enum: ["short", "medium", "long", "unknown"],
        required: true,
        default: "unknown",
      },
      hairDensity: {
        type: String,
        enum: ["thin", "medium", "thick", "unknown"],
        required: true,
        default: "unknown",
      },
      currentColor: { type: String },
      beardPresence: { type: Schema.Types.Mixed, default: "unknown" },
      beardLength: {
        type: String,
        enum: ["none", "stubble", "short", "medium", "full", "unknown"],
        default: "unknown",
      },
      beardCoverage: {
        type: String,
        enum: ["none", "patchy", "moderate", "full", "unknown"],
        default: "unknown",
      },
      confidence: { type: Number, required: true, min: 0, max: 1 },
      uncertaintyNote: { type: String },
    },
    userConfirmed: { type: Schema.Types.Mixed },
    wasCorrectedByUser: { type: Boolean, default: false },
    modelVersion: { type: String, required: true },
  },
  { timestamps: true }
);

HairAnalysisSchema.index({ userId: 1, createdAt: -1 });

export const HairAnalysis: Model<IHairAnalysis> =
  (mongoose.models.HairAnalysis as Model<IHairAnalysis>) ||
  mongoose.model<IHairAnalysis>("HairAnalysis", HairAnalysisSchema);
