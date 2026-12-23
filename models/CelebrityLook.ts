import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface ICelebrityAttribution {
  author: string;
  license: string;
  sourceUrl: string;
}

export interface ICelebrityBarberBlueprint {
  clipperGuards: string;
  topScissorTechnique: string;
  hairlineNapeDetails: string;
  beardMustacheTrim: string;
  stylingProducts: string;
  readThisToBarber: string;
}

export interface ICelebrityLook extends Document {
  slug: string;
  name: string;
  category: "actor" | "actress" | "athlete" | "music";
  genderFocus: "mens" | "womens" | "all";
  faceShapes: string[];
  imageUrl: string;
  imageAttribution: ICelebrityAttribution;
  hairStyleName: string;
  hairLengthSize: string;
  hairSilhouette: string;
  beardStyle: string;
  mustacheStyle: string;
  hairColorTone: string;
  bestForTextures: string[];
  isActive?: boolean;
  barberBlueprint: ICelebrityBarberBlueprint;
  createdAt: Date;
  updatedAt: Date;
}

const CelebrityLookSchema = new Schema<ICelebrityLook>(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ["actor", "actress", "athlete", "music"],
      required: true,
    },
    genderFocus: {
      type: String,
      enum: ["mens", "womens", "all"],
      required: true,
    },
    faceShapes: [{ type: String, required: true }],
    imageUrl: { type: String, required: true },
    imageAttribution: {
      author: { type: String, required: true },
      license: { type: String, required: true },
      sourceUrl: { type: String, required: true },
    },
    hairStyleName: { type: String, required: true },
    hairLengthSize: { type: String, required: true },
    hairSilhouette: { type: String, required: true },
    beardStyle: { type: String, required: true },
    mustacheStyle: { type: String, required: true },
    hairColorTone: { type: String, required: true },
    bestForTextures: [{ type: String, required: true }],
    isActive: { type: Boolean, default: true },
    barberBlueprint: {
      clipperGuards: { type: String, required: true },
      topScissorTechnique: { type: String, required: true },
      hairlineNapeDetails: { type: String, required: true },
      beardMustacheTrim: { type: String, required: true },
      stylingProducts: { type: String, required: true },
      readThisToBarber: { type: String, required: true },
    },
  },
  { timestamps: true }
);

CelebrityLookSchema.index({ genderFocus: 1, faceShapes: 1 });

export const CelebrityLook: Model<ICelebrityLook> =
  (mongoose.models.CelebrityLook as Model<ICelebrityLook>) ||
  mongoose.model<ICelebrityLook>("CelebrityLook", CelebrityLookSchema);
