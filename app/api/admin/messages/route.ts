import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Feedback } from "@/models/Feedback";
import { ContactMessage } from "@/models/ContactMessage";

export async function GET() {
  const authUser = await getCurrentUser();
  if (!authUser) {
    return NextResponse.json({ error: "Authentication required.", code: "UNAUTHORIZED" }, { status: 401 });
  }
  if (authUser.role !== "admin") {
    return NextResponse.json({ error: "Administrator access required.", code: "FORBIDDEN" }, { status: 403 });
  }

  try {
    await connectDB();
    const [feedback, messages] = await Promise.all([
      Feedback.find({}).sort({ createdAt: -1 }).limit(50).lean(),
      ContactMessage.find({}).sort({ createdAt: -1 }).limit(50).lean(),
    ]);
    return NextResponse.json({ feedback, messages });
  } catch (err) {
    console.error("GET /api/admin/messages error:", err);
    return NextResponse.json({ error: "Unable to load admin inbox.", code: "INTERNAL_ERROR" }, { status: 500 });
  }
}
