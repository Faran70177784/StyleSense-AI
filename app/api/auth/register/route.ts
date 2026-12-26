import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { UserPreference } from "@/models/UserPreference";
import { RegisterSchema } from "@/lib/validators";
import { checkPersistentRateLimit } from "@/lib/rate-limit";
import { getSystemConfig } from "@/lib/system-config";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = RegisterSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message ?? "Invalid registration details.";
      return NextResponse.json({ error: firstIssue, code: "VALIDATION_ERROR" }, { status: 400 });
    }

    await connectDB();

    const sysConfig = await getSystemConfig();
    if (!sysConfig.allowNewRegistrations) {
      return NextResponse.json(
        {
          error: "New account registrations are temporarily paused by the administrator.",
          code: "REGISTRATIONS_DISABLED",
        },
        { status: 403 }
      );
    }

    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const limit = await checkPersistentRateLimit(`register:${ip}`, 10, 15 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many registration attempts. Please try again shortly.", code: "RATE_LIMITED" },
        { status: 429 }
      );
    }

    const existing = await User.findOne({ email: parsed.data.email }).lean();
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists.", code: "EMAIL_EXISTS" },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);

    const user = await User.create({
      name: parsed.data.name,
      email: parsed.data.email,
      passwordHash,
      role: "user",
    });

    await UserPreference.create({
      userId: user._id,
      groomingCategory: parsed.data.groomingCategory,
    });

    return NextResponse.json(
      {
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          role: user.role,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Registration error:", err);
    return NextResponse.json(
      { error: "Unable to create account right now. Please try again.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
