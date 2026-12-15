import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { deleteRemoteAssetsReliably } from "@/lib/deletion-queue";
import { TryOnJob } from "@/models/TryOnJob";

const PatchTryOnSchema = z.object({
  isFavourite: z.boolean(),
});

export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const authUser = await getCurrentUser();
    if (!authUser) {
      return NextResponse.json({ error: "Please log in.", code: "UNAUTHORIZED" }, { status: 401 });
    }

    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Try-on record not found.", code: "NOT_FOUND" }, { status: 404 });
    }

    const parsed = PatchTryOnSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request.", code: "VALIDATION_ERROR" }, { status: 400 });
    }

    await connectDB();
    const updated = await TryOnJob.findOneAndUpdate(
      { _id: id, userId: authUser.id },
      { $set: { isFavourite: parsed.data.isFavourite } },
      { new: true }
    ).lean();

    if (!updated) {
      return NextResponse.json({ error: "Try-on record not found.", code: "NOT_FOUND" }, { status: 404 });
    }

    return NextResponse.json({ id: updated._id.toString(), isFavourite: updated.isFavourite });
  } catch (err) {
    console.error("PATCH /api/tryon/[id] error:", err);
    return NextResponse.json(
      { error: "Unable to update try-on.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}

export async function DELETE(_req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const authUser = await getCurrentUser();
    if (!authUser) {
      return NextResponse.json({ error: "Please log in.", code: "UNAUTHORIZED" }, { status: 401 });
    }

    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Try-on record not found.", code: "NOT_FOUND" }, { status: 404 });
    }

    await connectDB();
    const existing = await TryOnJob.findOne({ _id: id, userId: authUser.id }).lean();
    if (!existing) {
      return NextResponse.json({ error: "Try-on record not found.", code: "NOT_FOUND" }, { status: 404 });
    }

    const remoteDeletion = await deleteRemoteAssetsReliably(
      [existing.resultImagePublicId],
      "tryon_delete"
    );
    if (!remoteDeletion.safeToDeleteLocalReferences) {
      return NextResponse.json(
        {
          deleted: false,
          error:
            "Remote try-on image deletion failed and could not be queued for retry. Record preserved so deletion can be retried safely.",
          code: "REMOTE_DELETION_UNTRACKED",
          remoteDeletionStatus: remoteDeletion.remoteDeletionStatus,
        },
        { status: 503 }
      );
    }

    await TryOnJob.deleteOne({ _id: id, userId: authUser.id });
    return NextResponse.json(
      {
        deleted: true,
        remoteDeletionStatus: remoteDeletion.remoteDeletionStatus,
        allRemoteAssetsDeleted: remoteDeletion.allDeleted,
        queuedRemoteRetries: remoteDeletion.queuedForRetryCount,
      },
      { status: remoteDeletion.allDeleted ? 200 : 202 }
    );
  } catch (err) {
    console.error("DELETE /api/tryon/[id] error:", err);
    return NextResponse.json(
      { error: "Unable to delete try-on.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
