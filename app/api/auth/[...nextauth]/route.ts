import { NextRequest, NextResponse } from "next/server";
import { handlers } from "@/lib/auth";
import { connectDB, isDatabaseConfigured } from "@/lib/db";
import { checkPersistentRateLimit } from "@/lib/rate-limit";

export const { GET } = handlers;

export async function POST(req: NextRequest) {
  if (req.nextUrl.pathname.endsWith("/callback/credentials") && isDatabaseConfigured()) {
    try {
      await connectDB();
      const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
      const ipLimit = await checkPersistentRateLimit(`login-ip:${ip}`, 30, 15 * 60 * 1000, {
        failClosed: true,
      });
      if (!ipLimit.allowed) {
        return NextResponse.json(
          {
            error: "Too many sign-in attempts from this network. Please wait a few minutes and try again.",
            code: "RATE_LIMITED",
          },
          { status: 429 }
        );
      }
    } catch {
      // Fall through cleanly to Auth.js handler if pre-check fails
    }
  }

  return handlers.POST(req);
}
