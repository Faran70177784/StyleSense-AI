import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface IRoutineStep {
  stepId: string;
  title: string;
  frequency: "daily" | "weekly";
  productUsed?: string;
  completedToday: boolean;
}

export interface IRoutineLog extends Document {
  userId: Types.ObjectId;
  steps: IRoutineStep[];
  products: string[];
  lastHaircutDate?: Date;
  trimIntervalWeeks: number;
  lastCheckInDateKey?: string;
  createdAt: Date;
  updatedAt: Date;
}

const RoutineStepSchema = new Schema<IRoutineStep>(
  {
    stepId: { type: String, required: true, trim: true, maxlength: 64 },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    frequency: { type: String, enum: ["daily", "weekly"], default: "daily" },
    productUsed: { type: String, trim: true, maxlength: 80 },
    completedToday: { type: Boolean, default: false },
  },
  { _id: false }
);

const RoutineLogSchema = new Schema<IRoutineLog>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    steps: { type: [RoutineStepSchema], default: [] },
    products: [{ type: String, trim: true, maxlength: 80 }],
    lastHaircutDate: { type: Date },
    trimIntervalWeeks: { type: Number, min: 1, max: 24, default: 4 },
    lastCheckInDateKey: { type: String, maxlength: 20 },
  },
  { timestamps: true }
);

RoutineLogSchema.index({ userId: 1, updatedAt: -1 });

export const RoutineLog: Model<IRoutineLog> =
  (mongoose.models.RoutineLog as Model<IRoutineLog>) ||
  mongoose.model<IRoutineLog>("RoutineLog", RoutineLogSchema);
