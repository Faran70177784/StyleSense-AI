import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IPendingDeletion extends Document {
  publicId: string;
  deliveryType: "authenticated" | "upload";
  resourceType: "image";
  reason: "analysis_delete" | "tryon_delete" | "account_delete" | "consent_withdrawal";
  attempts: number;
  maxAttempts: number;
  lastError: string;
  status: "pending" | "completed" | "failed";
  nextRetryAt: Date;
  lockedUntil?: Date | null;
  completedAt?: Date;
  permanentlyFailedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const PendingDeletionSchema = new Schema<IPendingDeletion>(
  {
    publicId: { type: String, required: true, trim: true },
    deliveryType: { type: String, enum: ["authenticated", "upload"], default: "authenticated" },
    resourceType: { type: String, enum: ["image"], default: "image" },
    reason: {
      type: String,
      enum: ["analysis_delete", "tryon_delete", "account_delete", "consent_withdrawal"],
      required: true,
    },
    attempts: { type: Number, default: 1, min: 1 },
    maxAttempts: { type: Number, default: 8, min: 1 },
    lastError: { type: String, required: true },
    status: { type: String, enum: ["pending", "completed", "failed"], default: "pending" },
    nextRetryAt: { type: Date, required: true },
    lockedUntil: { type: Date, default: null },
    completedAt: { type: Date },
    permanentlyFailedAt: { type: Date },
  },
  { timestamps: true }
);

PendingDeletionSchema.index({ status: 1, nextRetryAt: 1, lockedUntil: 1 });
PendingDeletionSchema.index({ publicId: 1, status: 1 });

export const PendingDeletion: Model<IPendingDeletion> =
  (mongoose.models.PendingDeletion as Model<IPendingDeletion>) ||
  mongoose.model<IPendingDeletion>("PendingDeletion", PendingDeletionSchema);
