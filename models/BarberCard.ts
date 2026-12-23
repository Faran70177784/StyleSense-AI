import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface IBarberExecutionBlueprint {
  clipperGuardProgression: string;
  topScissorTechnique: string;
  hairlineAndNape: string;
  beardAndMustacheTrim: string;
  readThisToBarber: string;
}

export interface IBarberCard extends Document {
  userId: Types.ObjectId;
  sessionId?: Types.ObjectId;
  hairstyleId?: Types.ObjectId;
  beardStyleId?: Types.ObjectId;
  tryOnJobId?: Types.ObjectId;
  tryOnPreviewUrl?: string;
  shareToken?: string;
  isPublicShared: boolean;
  sharedAt?: Date;
  title: string;
  hairstyleName: string;
  beardStyleName?: string;
  mustacheStyleName?: string;
  faceShapeEstimate?: string;
  hairCharacteristics?: string;
  preferredLength?: string;
  maintenanceLevel?: string;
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
  referenceImageUrl?: string;
  createdAt: Date;
}

const BarberCardSchema = new Schema<IBarberCard>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    sessionId: { type: Schema.Types.ObjectId, ref: "AnalysisSession" },
    hairstyleId: { type: Schema.Types.ObjectId, ref: "Style" },
    beardStyleId: { type: Schema.Types.ObjectId, ref: "Style" },
    tryOnJobId: { type: Schema.Types.ObjectId, ref: "TryOnJob" },
    tryOnPreviewUrl: { type: String, maxlength: 260000 },
    shareToken: { type: String, trim: true, maxlength: 64 },
    isPublicShared: { type: Boolean, default: false },
    sharedAt: { type: Date },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    hairstyleName: { type: String, required: true, trim: true },
    beardStyleName: { type: String, trim: true },
    mustacheStyleName: { type: String, trim: true, maxlength: 80 },
    faceShapeEstimate: { type: String, trim: true },
    hairCharacteristics: { type: String, trim: true },
    preferredLength: { type: String, trim: true },
    maintenanceLevel: { type: String, trim: true },
    topStyle: { type: String, required: true },
    topLength: { type: String, required: true },
    sideStyle: { type: String, required: true },
    fadeType: { type: String, required: true },
    backStyle: { type: String, required: true },
    beardDetails: { type: String },
    stylingInstructions: { type: String, required: true },
    barberNotes: { type: String, maxlength: 500 },
    hairColorTone: { type: String, trim: true, maxlength: 140 },
    barberBlueprint: {
      clipperGuardProgression: { type: String, maxlength: 300 },
      topScissorTechnique: { type: String, maxlength: 300 },
      hairlineAndNape: { type: String, maxlength: 300 },
      beardAndMustacheTrim: { type: String, maxlength: 300 },
      readThisToBarber: { type: String, maxlength: 600 },
    },
    referenceImageUrl: { type: String },
  },
  { timestamps: true }
);

BarberCardSchema.index({ userId: 1, createdAt: -1 });
BarberCardSchema.index({ shareToken: 1 }, { unique: true, sparse: true });

export const BarberCard: Model<IBarberCard> =
  (mongoose.models.BarberCard as Model<IBarberCard>) ||
  mongoose.model<IBarberCard>("BarberCard", BarberCardSchema);
