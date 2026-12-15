import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface ISavedStyle extends Document {
  userId: Types.ObjectId;
  styleId: Types.ObjectId;
  sessionId?: Types.ObjectId;
  notes?: string;
  createdAt: Date;
}

const SavedStyleSchema = new Schema<ISavedStyle>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    styleId: { type: Schema.Types.ObjectId, ref: "Style", required: true },
    sessionId: { type: Schema.Types.ObjectId, ref: "AnalysisSession" },
    notes: { type: String, trim: true, maxlength: 300 },
  },
  { timestamps: true }
);

SavedStyleSchema.index({ userId: 1, styleId: 1 }, { unique: true });
SavedStyleSchema.index({ userId: 1, createdAt: -1 });

export const SavedStyle: Model<ISavedStyle> =
  (mongoose.models.SavedStyle as Model<ISavedStyle>) ||
  mongoose.model<ISavedStyle>("SavedStyle", SavedStyleSchema);
