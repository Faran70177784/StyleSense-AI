import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import {
  canAccessPrivateImage,
  generateShortLivedPrivateImageUrl,
  isCloudinaryConfigured,
} from "@/lib/cloudinary";
import { AnalysisSession } from "@/models/AnalysisSession";
import { TryOnJob } from "@/models/TryOnJob";

export const runtime = "nodejs";

/**
 * GET /api/images/[kind]/[id]
 * Private, owner-verified image delivery endpoint for personal photographs and try-on results.
 * - Verifies Auth.js session (401 if unauthenticated)
 * - Verifies MongoDB ownership (404 if not owned by authenticated user)
 * - Generates a short-lived signed Cloudinary URL server-side and streams bytes with no-store
 *   headers so permanent Cloudinary URLs are never exposed to the browser.
 */
export async function GET(
  _req: Request,
  context: { params: Promise<{ kind: string; id: string }> }
) {
  try {
    const authUser = await getCurrentUser();
    if (!authUser) {
      return NextResponse.json({ error: "Authentication required.", code: "UNAUTHORIZED" }, { status: 401 });
    }

    const { kind, id } = await context.params;
    if ((kind !== "session" && kind !== "tryon") || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Image not found.", code: "NOT_FOUND" }, { status: 404 });
    }

    await connectDB();

    let publicId: string | undefined | null = null;
    if (kind === "session") {
      const sessionDoc = await AnalysisSession.findOne({ _id: id, userId: authUser.id })
        .select("userId sourceImagePublicId")
        .lean();
      if (!sessionDoc || !canAccessPrivateImage(sessionDoc.userId, authUser.id)) {
        return NextResponse.json({ error: "Image not found.", code: "NOT_FOUND" }, { status: 404 });
      }
      publicId = sessionDoc.sourceImagePublicId;
    } else {
      const jobDoc = await TryOnJob.findOne({ _id: id, userId: authUser.id })
        .select("userId resultImagePublicId")
        .lean();
      if (!jobDoc || !canAccessPrivateImage(jobDoc.userId, authUser.id)) {
        return NextResponse.json({ error: "Image not found.", code: "NOT_FOUND" }, { status: 404 });
      }
      publicId = jobDoc.resultImagePublicId;
    }

    if (!publicId || publicId === "ephemeral") {
      return NextResponse.json(
        { error: "No stored image exists for this ephemeral session.", code: "NOT_STORED" },
        { status: 404 }
      );
    }

    if (!isCloudinaryConfigured()) {
      return NextResponse.json(
        { error: "Image storage provider is not configured.", code: "STORAGE_NOT_CONFIGURED" },
        { status: 503 }
      );
    }

    const signedUrl = generateShortLivedPrivateImageUrl(publicId, 180);
    const upstream = await fetch(signedUrl);
    if (!upstream.ok) {
      return NextResponse.json(
        { error: "Stored image could not be retrieved.", code: "UPSTREAM_IMAGE_ERROR" },
        { status: 502 }
      );
    }

    const bytes = await upstream.arrayBuffer();
    const contentType = upstream.headers.get("content-type") || "image/jpeg";

    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    console.error("GET /api/images/[kind]/[id] error:", err);
    return NextResponse.json(
      { error: "Unable to load private image.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
