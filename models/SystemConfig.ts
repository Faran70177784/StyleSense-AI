import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface ISystemConfig extends Document {
  key: string;
  enableFluxTryOn: boolean;
  enableAssistant: boolean;
  enableCelebrityLookbook: boolean;
  enablePublicQrSharing: boolean;
  enableSalonDirectory: boolean;
  allowNewRegistrations: boolean;
  maintenanceBannerEnabled: boolean;
  maintenanceBannerSeverity: "info" | "warning" | "maintenance";
  maintenanceBannerText: string;
  tryOnDailyQuota: number;
  assistantDailyQuota: number;
  updatedByEmail?: string;
  createdAt: Date;
  updatedAt: Date;
}

const SystemConfigSchema = new Schema<ISystemConfig>(
  {
    key: { type: String, required: true, unique: true, default: "default" },
    enableFluxTryOn: { type: Boolean, default: true },
    enableAssistant: { type: Boolean, default: true },
    enableCelebrityLookbook: { type: Boolean, default: true },
    enablePublicQrSharing: { type: Boolean, default: true },
    enableSalonDirectory: { type: Boolean, default: true },
    allowNewRegistrations: { type: Boolean, default: true },
    maintenanceBannerEnabled: { type: Boolean, default: false },
    maintenanceBannerSeverity: {
      type: String,
      enum: ["info", "warning", "maintenance"],
      default: "info",
    },
    maintenanceBannerText: { type: String, trim: true, maxlength: 280, default: "" },
    tryOnDailyQuota: { type: Number, min: 1, max: 50, default: 5 },
    assistantDailyQuota: { type: Number, min: 5, max: 200, default: 30 },
    updatedByEmail: { type: String, trim: true, lowercase: true },
  },
  { timestamps: true }
);

export const SystemConfig: Model<ISystemConfig> =
  (mongoose.models.SystemConfig as Model<ISystemConfig>) ||
  mongoose.model<ISystemConfig>("SystemConfig", SystemConfigSchema);
