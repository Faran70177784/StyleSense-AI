import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

import type { IBarberExecutionBlueprint } from "./BarberCard";

export interface ICardDraftSuggestion {
  title: string;
  hairstyleName: string;
  beardStyleName?: string;
  topStyle: string;
  topLength: string;
  sideStyle: string;
  fadeType: string;
  backStyle: string;
  beardDetails?: string;
  stylingInstructions: string;
  barberNotes?: string;
  hairColorTone?: string;
  barberBlueprint?: IBarberExecutionBlueprint;
}

export interface IAssistantMessage {
  role: "user" | "assistant";
  content: string;
  recommendedStyleSlugs?: string[];
  actionableSteps?: string[];
  suggestedCardDraft?: ICardDraftSuggestion;
  modelUsed?: string;
  source?: "cloudflare_llm" | "gemini_llm" | "openai_llm" | "deterministic_fallback";
  createdAt: Date;
}

export interface IAssistantThread extends Document {
  userId: Types.ObjectId;
  title: string;
  messages: IAssistantMessage[];
  modelUsed: string;
  createdAt: Date;
  updatedAt: Date;
}

const CardDraftSchema = new Schema<ICardDraftSuggestion>(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    hairstyleName: { type: String, required: true, trim: true, maxlength: 100 },
    beardStyleName: { type: String, trim: true, maxlength: 100 },
    topStyle: { type: String, required: true, maxlength: 200 },
    topLength: { type: String, required: true, maxlength: 120 },
    sideStyle: { type: String, required: true, maxlength: 200 },
    fadeType: { type: String, required: true, maxlength: 120 },
    backStyle: { type: String, required: true, maxlength: 200 },
    beardDetails: { type: String, maxlength: 300 },
    stylingInstructions: { type: String, required: true, maxlength: 800 },
    barberNotes: { type: String, maxlength: 400 },
    hairColorTone: { type: String, maxlength: 140 },
    barberBlueprint: { type: Schema.Types.Mixed },
  },
  { _id: false }
);

const AssistantMessageSchema = new Schema<IAssistantMessage>(
  {
    role: { type: String, enum: ["user", "assistant"], required: true },
    content: { type: String, required: true, maxlength: 4000 },
    recommendedStyleSlugs: [{ type: String, maxlength: 100 }],
    actionableSteps: [{ type: String, maxlength: 300 }],
    suggestedCardDraft: { type: CardDraftSchema },
    modelUsed: { type: String, maxlength: 120 },
    source: {
      type: String,
      enum: ["cloudflare_llm", "gemini_llm", "openai_llm", "deterministic_fallback"],
    },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const AssistantThreadSchema = new Schema<IAssistantThread>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true, trim: true, maxlength: 120, default: "Style Consultation" },
    messages: { type: [AssistantMessageSchema], default: [] },
    modelUsed: { type: String, default: "grounded-stylist-engine-v1.0", maxlength: 120 },
  },
  { timestamps: true }
);

AssistantThreadSchema.index({ userId: 1, updatedAt: -1 });

export const AssistantThread: Model<IAssistantThread> =
  (mongoose.models.AssistantThread as Model<IAssistantThread>) ||
  mongoose.model<IAssistantThread>("AssistantThread", AssistantThreadSchema);
