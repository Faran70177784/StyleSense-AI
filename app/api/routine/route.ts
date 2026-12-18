import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { executeRoutineGet, executeRoutineMutation } from "@/lib/routine-service";

export async function GET() {
  try {
    const authUser = await getCurrentUser();
    if (!authUser) {
      return NextResponse.json({ error: "Please log in.", code: "UNAUTHORIZED" }, { status: 401 });
    }
    const res = await executeRoutineGet({ getUser: async () => ({ id: authUser.id }) });
    return NextResponse.json(res.body, { status: res.status });
  } catch (err) {
    console.error("GET /api/routine error:", err);
    return NextResponse.json(
      { error: "Unable to load routine.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}

async function handleWrite(req: Request) {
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
    const res = await executeRoutineMutation(body, {
      getUser: async () => ({ id: authUser.id }),
    });
    return NextResponse.json(res.body, { status: res.status });
  } catch (err) {
    console.error("Routine mutation error:", err);
    return NextResponse.json(
      { error: "Unable to update routine.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  return handleWrite(req);
}

export async function PATCH(req: Request) {
  return handleWrite(req);
}

export async function DELETE(req: Request) {
  try {
    const authUser = await getCurrentUser();
    if (!authUser) {
      return NextResponse.json({ error: "Please log in.", code: "UNAUTHORIZED" }, { status: 401 });
    }
    const { searchParams } = new URL(req.url);
    const stepId = searchParams.get("stepId");
    if (!stepId) {
      return NextResponse.json(
        { error: "stepId query parameter is required.", code: "VALIDATION_ERROR" },
        { status: 400 }
      );
    }
    const res = await executeRoutineMutation(
      { action: "delete_step", stepId },
      { getUser: async () => ({ id: authUser.id }) }
    );
    return NextResponse.json(res.body, { status: res.status });
  } catch (err) {
    console.error("DELETE /api/routine error:", err);
    return NextResponse.json(
      { error: "Unable to delete routine step.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
