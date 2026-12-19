import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface IAnalysisSession extends Document {
  userId: Types.ObjectId;
  sourceImageUrl: string;
  sourceImagePublicId: string;
  status: "uploaded" | "face_analyzed" | "hair_analyzed" | "confirmed" | "recommended";
  faceAnalysisId?: Types.ObjectId;
  hairAnalysisId?: Types.ObjectId;
  topStyleName?: string;
  confirmedFaceShape?: string;
  captureQuality?: {
    score: number;
    warnings: string[];
    lightingOk: boolean;
    poseOk: boolean;
    framingOk?: boolean;
    framesAveraged?: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

const AnalysisSessionSchema = new Schema<IAnalysisSession>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    sourceImageUrl: { type: String, required: true },
    sourceImagePublicId: { type: String, required: true },
    status: {
      type: String,
      enum: ["uploaded", "face_analyzed", "hair_analyzed", "confirmed", "recommended"],
      default: "uploaded",
    },
    faceAnalysisId: { type: Schema.Types.ObjectId, ref: "FaceAnalysis" },
    hairAnalysisId: { type: Schema.Types.ObjectId, ref: "HairAnalysis" },
    topStyleName: { type: String },
    confirmedFaceShape: { type: String },
    captureQuality: {
      score: { type: Number, min: 0, max: 100 },
      warnings: [{ type: String }],
      lightingOk: { type: Boolean },
      poseOk: { type: Boolean },
      framingOk: { type: Boolean },
      framesAveraged: { type: Number },
    },
  },
  { timestamps: true }
);

AnalysisSessionSchema.index({ userId: 1, createdAt: -1 });

export const AnalysisSession: Model<IAnalysisSession> =
  (mongoose.models.AnalysisSession as Model<IAnalysisSession>) ||
  mongoose.model<IAnalysisSession>("AnalysisSession", AnalysisSessionSchema);
