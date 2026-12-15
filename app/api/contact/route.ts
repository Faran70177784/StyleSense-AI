import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { ContactSchema } from "@/lib/validators";
import { checkPersistentRateLimit } from "@/lib/rate-limit";
import { ContactMessage } from "@/models/ContactMessage";

/**
 * POST /api/contact
 * Validates and persists contact form submissions in MongoDB.
 * Email delivery (e.g. Resend / SMTP) is intentionally decoupled; configure an email
 * webhook or provider in docs/DEPLOYMENT_GUIDE.md when deploying to production.
 */
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = ContactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Please check your contact form inputs.",
          code: "VALIDATION_ERROR",
        },
        { status: 400 }
      );
    }

    await connectDB();

    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const limit = await checkPersistentRateLimit(`contact:${ip}`, 5, 15 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many messages sent recently. Please try again in 15 minutes.", code: "RATE_LIMITED" },
        { status: 429 }
      );
    }

    const doc = await ContactMessage.create({
      name: parsed.data.name,
      email: parsed.data.email,
      subject: parsed.data.subject,
      message: parsed.data.message,
      status: "new",
    });

    return NextResponse.json(
      {
        id: doc._id.toString(),
        status: "saved",
        message: "Your message has been saved for review.",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/contact error:", err);
    return NextResponse.json(
      {
        error: "Unable to save your message right now. Please try again shortly.",
        code: "INTERNAL_ERROR",
      },
      { status: 500 }
    );
  }
}
