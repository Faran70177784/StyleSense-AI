import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

import type { IBarberExecutionBlueprint } from "./BarberCard";

export interface IStyleDecisionSummary {
  hairSizeAndLength: {
    topLength: string;
    sideTaper: string;
  };
  hairShapeAndSilhouette: string;
  beardAndMustachePairing: {
    beardStyle: string;
    mustacheShape: string;
    cheekAndNeckline: string;
  };
  hairColorTone: {
    recommendedShade: string;
    undertoneGuidance: string;
  };
  whyThisSuitsYou: string[];
  lookEffectSummary: string;
}

export interface IFaceEnhancementCoach {
  faceShape: string;
  proportionInsights: string[];
  actionableTips: Array<{
    area: string;
    title: string;
    guidance: string;
  }>;
}

export interface IRecommendationItem {
  styleId: Types.ObjectId;
  rank: number;
  matchScore: number;
  scoreBreakdown: Record<string, number>;
  explanation: string;
  pairedBeardId?: Types.ObjectId;
  barberCard: {
    topStyle: string;
    topLength: string;
    sideStyle: string;
    fadeType: string;
    backStyle: string;
    beardDetails?: string;
    stylingInstructions: string;
  };
  decisionSummary?: IStyleDecisionSummary;
  barberBlueprint?: IBarberExecutionBlueprint;
}

export interface IRecommendation extends Document {
  userId: Types.ObjectId;
  sessionId: Types.ObjectId;
  recommendationType: "hairstyle" | "beard";
  items: IRecommendationItem[];
  faceEnhancementCoach?: IFaceEnhancementCoach;
  explanationSource: "llm_grounded" | "deterministic_fallback";
  modelVersion: string;
  createdAt: Date;
}

const RecommendationSchema = new Schema<IRecommendation>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    sessionId: { type: Schema.Types.ObjectId, ref: "AnalysisSession", required: true },
    recommendationType: { type: String, enum: ["hairstyle", "beard"], required: true },
    items: [
      {
        styleId: { type: Schema.Types.ObjectId, ref: "Style", required: true },
        rank: { type: Number, required: true },
        matchScore: { type: Number, required: true, min: 0, max: 100 },
        scoreBreakdown: { type: Schema.Types.Mixed },
        explanation: { type: String, required: true },
        pairedBeardId: { type: Schema.Types.ObjectId, ref: "Style" },
        barberCard: {
          topStyle: String,
          topLength: String,
          sideStyle: String,
          fadeType: String,
          backStyle: String,
          beardDetails: String,
          stylingInstructions: String,
        },
        decisionSummary: { type: Schema.Types.Mixed },
        barberBlueprint: { type: Schema.Types.Mixed },
      },
    ],
    faceEnhancementCoach: { type: Schema.Types.Mixed },
    explanationSource: {
      type: String,
      enum: ["llm_grounded", "deterministic_fallback"],
      default: "deterministic_fallback",
    },
    modelVersion: { type: String, required: true },
  },
  { timestamps: true }
);

RecommendationSchema.index({ sessionId: 1, recommendationType: 1 });
RecommendationSchema.index({ userId: 1, createdAt: -1 });

export const Recommendation: Model<IRecommendation> =
  (mongoose.models.Recommendation as Model<IRecommendation>) ||
  mongoose.model<IRecommendation>("Recommendation", RecommendationSchema);
