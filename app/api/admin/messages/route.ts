import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { connectDB } from "@/lib/db";
import { ContactMessage } from "@/models/ContactMessage";
import { Feedback } from "@/models/Feedback";

export const runtime = "nodejs";

export async function GET() {
  const gate = await requireAdmin();
  if (gate.error) return gate.error;

  try {
    await connectDB();
    const [messages, feedback] = await Promise.all([
      ContactMessage.find({}).sort({ createdAt: -1 }).limit(50).lean(),
      Feedback.find({}).sort({ createdAt: -1 }).limit(50).lean(),
    ]);
    return NextResponse.json({ messages, feedback });
  } catch (err) {
    console.error("GET /api/admin/messages error:", err);
    return NextResponse.json(
      { error: "Unable to load messages.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
