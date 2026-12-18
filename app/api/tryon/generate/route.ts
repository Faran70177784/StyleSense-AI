import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { executeTryOnGenerate } from "@/lib/tryon-generate";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(req: Request) {
  try {
    const authUser = await getCurrentUser();
    if (!authUser) {
      return NextResponse.json({ error: "Please log in.", code: "UNAUTHORIZED" }, { status: 401 });
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body.", code: "VALIDATION_ERROR" },
        { status: 400 }
      );
    }

    const res = await executeTryOnGenerate(body, {
      getUser: async () => ({ id: authUser.id }),
    });
    return NextResponse.json(res.body, { status: res.status });
  } catch (err) {
    console.error("POST /api/tryon/generate error:", err);
    return NextResponse.json(
      { error: "Generative try-on failed. Please try again.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
