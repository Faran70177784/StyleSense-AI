import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export type TryOnProviderId =
  | "mediapipe-mask-recolor"
  | "mediapipe-on-device-composite"
  | "cloudflare-flux2-klein-4b"
  | "replicate-instantid"
  | "fal-flux-dev";

export interface ITryOnJob extends Document {
  userId: Types.ObjectId;
  sessionId: Types.ObjectId;
  analysisId?: Types.ObjectId;
  styleId?: Types.ObjectId;
  hairstyleId?: Types.ObjectId;
  hairstyleName?: string;
  beardId?: Types.ObjectId;
  beardName?: string;
  mustacheStyle?: string;
  selectionMode?: "auto" | "manual";
  customNotes?: string;
  lookSlot?: "A" | "B";
  targetColorName?: string;
  celebritySlug?: string;
  celebrityName?: string;
  tryOnType: "hair_color" | "hairstyle" | "beard" | "hairstyle_beard";
  parameters: {
    targetColorHex?: string;
    intensity?: number;
    promptHint?: string;
  };
  prompt?: string;
  modelUsed?: string;
  baseImageUrl?: string;
  generatedImageUrl?: string;
  previewDataUrl?: string;
  status: "processing" | "completed" | "failed";
  resultImageUrl?: string;
  resultImagePublicId?: string;
  provider: TryOnProviderId;
  latencyMs?: number;
  quotaConsumed: boolean;
  savedToLookbook: boolean;
  isFavourite: boolean;
  errorMessage?: string;
  createdAt: Date;
}

const TryOnJobSchema = new Schema<ITryOnJob>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    sessionId: { type: Schema.Types.ObjectId, ref: "AnalysisSession", required: true },
    analysisId: { type: Schema.Types.ObjectId, ref: "AnalysisSession" },
    styleId: { type: Schema.Types.ObjectId, ref: "Style" },
    hairstyleId: { type: Schema.Types.ObjectId, ref: "Style" },
    hairstyleName: { type: String, trim: true, maxlength: 120 },
    beardId: { type: Schema.Types.ObjectId, ref: "Style" },
    beardName: { type: String, trim: true, maxlength: 120 },
    mustacheStyle: { type: String, trim: true, maxlength: 80 },
    selectionMode: { type: String, enum: ["auto", "manual"] },
    customNotes: { type: String, trim: true, maxlength: 240 },
    lookSlot: { type: String, enum: ["A", "B"] },
    targetColorName: { type: String, trim: true, maxlength: 80 },
    celebritySlug: { type: String, trim: true, maxlength: 80 },
    celebrityName: { type: String, trim: true, maxlength: 120 },
    tryOnType: {
      type: String,
      enum: ["hair_color", "hairstyle", "beard", "hairstyle_beard"],
      required: true,
    },
    parameters: {
      targetColorHex: String,
      intensity: Number,
      promptHint: String,
    },
    prompt: { type: String, maxlength: 1500 },
    modelUsed: { type: String, trim: true, maxlength: 120 },
    baseImageUrl: { type: String, maxlength: 500 },
    generatedImageUrl: { type: String, maxlength: 500 },
    previewDataUrl: { type: String, maxlength: 260000 },
    status: { type: String, enum: ["processing", "completed", "failed"], default: "processing" },
    resultImageUrl: { type: String },
    resultImagePublicId: { type: String },
    provider: {
      type: String,
      enum: [
        "mediapipe-mask-recolor",
        "mediapipe-on-device-composite",
        "cloudflare-flux2-klein-4b",
        "replicate-instantid",
        "fal-flux-dev",
      ],
      required: true,
    },
    latencyMs: { type: Number },
    quotaConsumed: { type: Boolean, default: false },
    savedToLookbook: { type: Boolean, default: false },
    isFavourite: { type: Boolean, default: false },
    errorMessage: { type: String },
  },
  { timestamps: true }
);

TryOnJobSchema.index({ userId: 1, analysisId: 1, createdAt: -1 });
TryOnJobSchema.index({ userId: 1, createdAt: -1 });
TryOnJobSchema.index({ sessionId: 1 });
TryOnJobSchema.index({ userId: 1, isFavourite: 1 });
TryOnJobSchema.index({ userId: 1, savedToLookbook: 1, createdAt: -1 });

export const TryOnJob: Model<ITryOnJob> =
  (mongoose.models.TryOnJob as Model<ITryOnJob>) ||
  mongoose.model<ITryOnJob>("TryOnJob", TryOnJobSchema);
