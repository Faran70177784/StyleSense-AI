import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  executeAssistantDelete,
  executeAssistantGet,
  handleAssistantPostRequest,
} from "@/lib/assistant-service";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function GET(req: Request) {
  try {
    const authUser = await getCurrentUser();
    if (!authUser) {
      return NextResponse.json({ error: "Please log in.", code: "UNAUTHORIZED" }, { status: 401 });
    }
    const { searchParams } = new URL(req.url);
    const res = await executeAssistantGet(searchParams.get("threadId"), {
      getUser: async () => ({ id: authUser.id }),
    });
    return NextResponse.json(res.body, { status: res.status });
  } catch (err) {
    console.error("GET /api/assistant error:", err);
    return NextResponse.json(
      { error: "Unable to load AI Stylist conversations.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const res = await handleAssistantPostRequest(req);
    return NextResponse.json(res.body, { status: res.status });
  } catch (err) {
    console.error("POST /api/assistant error:", err);
    return NextResponse.json(
      { error: "AI Stylist assistant failed. Please try again.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const authUser = await getCurrentUser();
    if (!authUser) {
      return NextResponse.json({ error: "Please log in.", code: "UNAUTHORIZED" }, { status: 401 });
    }
    const { searchParams } = new URL(req.url);
    const res = await executeAssistantDelete(searchParams.get("threadId"), {
      getUser: async () => ({ id: authUser.id }),
    });
    return NextResponse.json(res.body, { status: res.status });
  } catch (err) {
    console.error("DELETE /api/assistant error:", err);
    return NextResponse.json(
      { error: "Unable to delete thread.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
