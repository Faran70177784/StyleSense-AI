import { NextResponse } from "next/server";
import { executePublicSharedCardLookup } from "@/lib/barber-share-service";

export async function GET(
  _req: Request,
  context: { params: Promise<{ shareToken: string }> }
) {
  try {
    const { shareToken } = await context.params;
    const res = await executePublicSharedCardLookup(shareToken);
    return NextResponse.json(res.body, { status: res.status });
  } catch (err) {
    console.error("GET /api/barber-cards/public/[shareToken] error:", err);
    return NextResponse.json(
      { error: "Unable to load shared consultation card.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
