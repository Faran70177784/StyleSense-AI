import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash: string;
  role: "user" | "admin";
  status: "active" | "suspended";
  photoConsentAccepted: boolean;
  photoConsentAt?: Date;
  dailyQuota: {
    dateKey: string;
    analysisCount: number;
    tryOnCount: number;
    colorPreviewCount: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ["user", "admin"], default: "user", index: true },
    status: { type: String, enum: ["active", "suspended"], default: "active", index: true },
    photoConsentAccepted: { type: Boolean, default: false },
    photoConsentAt: { type: Date },
    dailyQuota: {
      dateKey: { type: String, default: "" },
      analysisCount: { type: Number, default: 0 },
      tryOnCount: { type: Number, default: 0 },
      colorPreviewCount: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

export const User: Model<IUser> =
  (mongoose.models.User as Model<IUser>) || mongoose.model<IUser>("User", UserSchema);
