import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { BarberCardSchema } from "@/lib/validators";
import { buildBarberExecutionBlueprint } from "@/lib/recommender";
import { BarberCard } from "@/models/BarberCard";
import { TryOnJob } from "@/models/TryOnJob";

export async function GET() {
  try {
    const authUser = await getCurrentUser();
    if (!authUser) {
      return NextResponse.json({ error: "Please log in.", code: "UNAUTHORIZED" }, { status: 401 });
    }
    await connectDB();
    const cards = await BarberCard.find({ userId: authUser.id })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    return NextResponse.json({ cards });
  } catch (err) {
    console.error("GET /api/barber-cards error:", err);
    return NextResponse.json(
      { error: "Unable to load barber reference cards.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const authUser = await getCurrentUser();
    if (!authUser) {
      return NextResponse.json({ error: "Please log in.", code: "UNAUTHORIZED" }, { status: 401 });
    }
    const body = await req.json();
    const parsed = BarberCardSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid barber card payload.", code: "VALIDATION_ERROR" },
        { status: 400 }
      );
    }

    await connectDB();

    let verifiedTryOnJobId: mongoose.Types.ObjectId | undefined;
    if (parsed.data.tryOnJobId && mongoose.Types.ObjectId.isValid(parsed.data.tryOnJobId)) {
      const ownedJob = await TryOnJob.findOne({
        _id: parsed.data.tryOnJobId,
        userId: authUser.id,
      })
        .select("_id")
        .lean();
      if (ownedJob) {
        verifiedTryOnJobId = ownedJob._id;
      }
    }

    const fallbackBlueprint = buildBarberExecutionBlueprint(
      {
        name: parsed.data.hairstyleName,
        category: parsed.data.beardStyleId && !parsed.data.hairstyleId ? "beard" : "men_hair",
        barberSpec: {
          topStyle: parsed.data.topStyle,
          topLength: parsed.data.topLength,
          sideStyle: parsed.data.sideStyle,
          fadeType: parsed.data.fadeType,
          backStyle: parsed.data.backStyle,
          beardDetails: parsed.data.beardDetails,
          stylingInstructions: parsed.data.stylingInstructions,
        },
      },
      {
        beardName: parsed.data.beardStyleName,
        beardDetails: parsed.data.beardDetails,
        mustacheStyle: parsed.data.mustacheStyleName,
        faceShape: parsed.data.faceShapeEstimate,
        customNotes: parsed.data.barberNotes,
      }
    );

    const card = await BarberCard.create({
      userId: authUser.id,
      sessionId:
        parsed.data.sessionId && mongoose.Types.ObjectId.isValid(parsed.data.sessionId)
          ? parsed.data.sessionId
          : undefined,
      hairstyleId:
        parsed.data.hairstyleId && mongoose.Types.ObjectId.isValid(parsed.data.hairstyleId)
          ? parsed.data.hairstyleId
          : undefined,
      beardStyleId:
        parsed.data.beardStyleId && mongoose.Types.ObjectId.isValid(parsed.data.beardStyleId)
          ? parsed.data.beardStyleId
          : undefined,
      tryOnJobId: verifiedTryOnJobId,
      tryOnPreviewUrl: parsed.data.tryOnPreviewUrl,
      title: parsed.data.title || parsed.data.hairstyleName,
      hairstyleName: parsed.data.hairstyleName,
      beardStyleName: parsed.data.beardStyleName,
      mustacheStyleName: parsed.data.mustacheStyleName,
      faceShapeEstimate: parsed.data.faceShapeEstimate,
      hairCharacteristics: parsed.data.hairCharacteristics,
      preferredLength: parsed.data.preferredLength,
      maintenanceLevel: parsed.data.maintenancePreference,
      topStyle: parsed.data.topStyle,
      topLength: parsed.data.topLength,
      sideStyle: parsed.data.sideStyle,
      fadeType: parsed.data.fadeType,
      backStyle: parsed.data.backStyle,
      beardDetails: parsed.data.beardDetails,
      stylingInstructions: parsed.data.stylingInstructions,
      barberNotes: parsed.data.barberNotes,
      hairColorTone: parsed.data.hairColorTone,
      barberBlueprint: parsed.data.barberBlueprint ?? fallbackBlueprint,
      referenceImageUrl: parsed.data.referenceImageUrl,
    });

    return NextResponse.json({ id: card._id.toString(), card }, { status: 201 });
  } catch (err) {
    console.error("POST /api/barber-cards error:", err);
    return NextResponse.json(
      { error: "Unable to save barber reference card.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const authUser = await getCurrentUser();
    if (!authUser) {
      return NextResponse.json({ error: "Please log in.", code: "UNAUTHORIZED" }, { status: 401 });
    }
    const url = new URL(req.url);
    const id = url.searchParams.get("id");
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Valid card id is required.", code: "VALIDATION_ERROR" }, { status: 400 });
    }
    await connectDB();
    const deleted = await BarberCard.findOneAndDelete({ _id: id, userId: authUser.id });
    if (!deleted) {
      return NextResponse.json({ error: "Barber card not found.", code: "NOT_FOUND" }, { status: 404 });
    }
    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error("DELETE /api/barber-cards error:", err);
    return NextResponse.json(
      { error: "Unable to delete barber reference card.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
