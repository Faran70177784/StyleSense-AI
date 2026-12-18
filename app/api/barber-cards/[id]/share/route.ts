import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { executeBarberCardShare } from "@/lib/barber-share-service";

export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const authUser = await getCurrentUser();
    if (!authUser) {
      return NextResponse.json({ error: "Please log in.", code: "UNAUTHORIZED" }, { status: 401 });
    }

    let body: unknown = { action: "enable" };
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body.", code: "VALIDATION_ERROR" },
        { status: 400 }
      );
    }

    const { id } = await context.params;
    const res = await executeBarberCardShare(id, body, {
      getUser: async () => ({ id: authUser.id }),
    });
    return NextResponse.json(res.body, { status: res.status });
  } catch (err) {
    console.error("POST /api/barber-cards/[id]/share error:", err);
    return NextResponse.json(
      { error: "Unable to update consultation share link.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
