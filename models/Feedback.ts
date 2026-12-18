import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface IFeedback extends Document {
  userId: Types.ObjectId;
  sessionId: Types.ObjectId;
  targetType: "face_analysis" | "hair_analysis" | "recommendation" | "tryon";
  wasAccurate: boolean;
  comment?: string;
  createdAt: Date;
}

const FeedbackSchema = new Schema<IFeedback>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    sessionId: { type: Schema.Types.ObjectId, ref: "AnalysisSession", required: true },
    targetType: {
      type: String,
      enum: ["face_analysis", "hair_analysis", "recommendation", "tryon"],
      required: true,
    },
    wasAccurate: { type: Boolean, required: true },
    comment: { type: String, trim: true, maxlength: 500 },
  },
  { timestamps: true }
);

FeedbackSchema.index({ userId: 1, sessionId: 1, targetType: 1 });
FeedbackSchema.index({ userId: 1, createdAt: -1 });

export const Feedback: Model<IFeedback> =
  (mongoose.models.Feedback as Model<IFeedback>) ||
  mongoose.model<IFeedback>("Feedback", FeedbackSchema);
