import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface IFaceAnalysis extends Document {
  userId: Types.ObjectId;
  sessionId: Types.ObjectId;
  qualityChecks: {
    faceCount: number;
    yawDeg: number;
    pitchDeg: number;
    brightnessScore: number;
    sharpnessScore?: number;
    passed: boolean;
  };
  ratios: {
    lengthToWidth: number;
    foreheadToJaw: number;
    cheekboneToJaw: number;
    chinAngleDeg: number;
  };
  estimatedFaceShape: "oval" | "round" | "square" | "oblong" | "heart" | "diamond" | "inconclusive";
  secondaryFaceShape?: string;
  confidence: number; // Heuristic analysis quality score (0..1), NOT statistically calibrated probability
  userCorrectedFaceShape?: string;
  modelVersion: string;
  createdAt: Date;
}

const FaceAnalysisSchema = new Schema<IFaceAnalysis>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    sessionId: { type: Schema.Types.ObjectId, ref: "AnalysisSession", required: true, unique: true },
    qualityChecks: {
      faceCount: { type: Number, required: true },
      yawDeg: { type: Number, required: true },
      pitchDeg: { type: Number, required: true },
      brightnessScore: { type: Number, required: true },
      sharpnessScore: { type: Number },
      passed: { type: Boolean, required: true },
    },
    ratios: {
      lengthToWidth: { type: Number, required: true },
      foreheadToJaw: { type: Number, required: true },
      cheekboneToJaw: { type: Number, required: true },
      chinAngleDeg: { type: Number, required: true },
    },
    estimatedFaceShape: {
      type: String,
      enum: ["oval", "round", "square", "oblong", "heart", "diamond", "inconclusive"],
      required: true,
    },
    secondaryFaceShape: { type: String },
    confidence: { type: Number, required: true, min: 0, max: 1 },
    userCorrectedFaceShape: { type: String },
    modelVersion: { type: String, required: true },
  },
  { timestamps: true }
);

FaceAnalysisSchema.index({ userId: 1, createdAt: -1 });

export const FaceAnalysis: Model<IFaceAnalysis> =
  (mongoose.models.FaceAnalysis as Model<IFaceAnalysis>) ||
  mongoose.model<IFaceAnalysis>("FaceAnalysis", FaceAnalysisSchema);
