import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface IConsentRecord extends Document {
  userId: Types.ObjectId;
  sessionId?: Types.ObjectId;
  processForAnalysis: boolean;
  storeImageForHistory: boolean;
  externalGenerativePreview: boolean;
  academicEvaluationUse: boolean;
  consentVersion: string;
  withdrawnAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ConsentRecordSchema = new Schema<IConsentRecord>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    sessionId: { type: Schema.Types.ObjectId, ref: "AnalysisSession" },
    processForAnalysis: { type: Boolean, required: true, default: false },
    storeImageForHistory: { type: Boolean, required: true, default: false },
    externalGenerativePreview: { type: Boolean, required: true, default: false },
    academicEvaluationUse: { type: Boolean, required: true, default: false },
    consentVersion: { type: String, required: true, default: "v1.1" },
    withdrawnAt: { type: Date },
  },
  { timestamps: true }
);

ConsentRecordSchema.index({ userId: 1, createdAt: -1 });
ConsentRecordSchema.index({ userId: 1, sessionId: 1, createdAt: -1 });

export const ConsentRecord: Model<IConsentRecord> =
  (mongoose.models.ConsentRecord as Model<IConsentRecord>) ||
  mongoose.model<IConsentRecord>("ConsentRecord", ConsentRecordSchema);
