import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export type AdminAuditTargetType =
  | "system_config"
  | "user"
  | "style"
  | "celebrity"
  | "barber_card";

export interface IAdminAuditLog extends Document {
  actorId?: Types.ObjectId;
  actorEmail: string;
  action: string;
  targetType: AdminAuditTargetType;
  targetId: string;
  summary: string;
  createdAt: Date;
}

const AdminAuditLogSchema = new Schema<IAdminAuditLog>(
  {
    actorId: { type: Schema.Types.ObjectId, ref: "User" },
    actorEmail: { type: String, required: true, lowercase: true, trim: true },
    action: { type: String, required: true, trim: true, maxlength: 80 },
    targetType: {
      type: String,
      enum: ["system_config", "user", "style", "celebrity", "barber_card"],
      required: true,
    },
    targetId: { type: String, required: true, trim: true, maxlength: 120 },
    summary: { type: String, required: true, trim: true, maxlength: 400 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

AdminAuditLogSchema.index({ createdAt: -1 });
AdminAuditLogSchema.index({ targetType: 1, createdAt: -1 });

export const AdminAuditLog: Model<IAdminAuditLog> =
  (mongoose.models.AdminAuditLog as Model<IAdminAuditLog>) ||
  mongoose.model<IAdminAuditLog>("AdminAuditLog", AdminAuditLogSchema);
