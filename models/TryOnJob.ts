import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface ITryOnJob extends Document {
  userId: Types.ObjectId;
  sessionId: Types.ObjectId;
  styleId?: Types.ObjectId;
  tryOnType: "hair_color" | "hairstyle" | "beard";
  parameters: {
    targetColorHex?: string;
    intensity?: number;
    promptHint?: string;
  };
  status: "processing" | "completed" | "failed";
  resultImageUrl?: string;
  resultImagePublicId?: string;
  provider: "mediapipe-mask-recolor" | "cloudflare-flux2-klein-4b";
  latencyMs?: number;
  isFavourite: boolean;
  errorMessage?: string;
  createdAt: Date;
}

const TryOnJobSchema = new Schema<ITryOnJob>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    sessionId: { type: Schema.Types.ObjectId, ref: "AnalysisSession", required: true },
    styleId: { type: Schema.Types.ObjectId, ref: "Style" },
    tryOnType: { type: String, enum: ["hair_color", "hairstyle", "beard"], required: true },
    parameters: {
      targetColorHex: String,
      intensity: Number,
      promptHint: String,
    },
    status: { type: String, enum: ["processing", "completed", "failed"], default: "processing" },
    resultImageUrl: { type: String },
    resultImagePublicId: { type: String },
    provider: {
      type: String,
      enum: ["mediapipe-mask-recolor", "cloudflare-flux2-klein-4b"],
      required: true,
    },
    latencyMs: { type: Number },
    isFavourite: { type: Boolean, default: false },
    errorMessage: { type: String },
  },
  { timestamps: true }
);

TryOnJobSchema.index({ userId: 1, createdAt: -1 });
TryOnJobSchema.index({ sessionId: 1 });
TryOnJobSchema.index({ userId: 1, isFavourite: 1 });

export const TryOnJob: Model<ITryOnJob> =
  (mongoose.models.TryOnJob as Model<ITryOnJob>) ||
  mongoose.model<ITryOnJob>("TryOnJob", TryOnJobSchema);
