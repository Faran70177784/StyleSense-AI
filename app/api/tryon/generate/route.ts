import { NextResponse } from "next/server";
import { executeTryOnGenerate } from "@/lib/tryon-generate";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const res = await executeTryOnGenerate(body);
    return NextResponse.json(res.body, { status: res.status });
  } catch (err) {
    console.error("POST /api/tryon/generate error:", err);
    return NextResponse.json(
      { error: "Generative try-on failed. Please try again.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
