import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { recordAdminAudit } from "@/lib/admin-audit";
import {
  getSystemConfig,
  SystemConfigPatchSchema,
  updateSystemConfig,
} from "@/lib/system-config";

export const runtime = "nodejs";

export async function GET() {
  const gate = await requireAdmin();
  if (gate.error) return gate.error;

  try {
    const config = await getSystemConfig({ bypassCache: true });
    return NextResponse.json({ config });
  } catch (err) {
    console.error("GET /api/admin/config error:", err);
    return NextResponse.json(
      { error: "Unable to load system configuration.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  // Auth-Before-JSON strictly enforced
  const gate = await requireAdmin();
  if (gate.error) return gate.error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body.", code: "VALIDATION_ERROR" },
      { status: 400 }
    );
  }

  const parsed = SystemConfigPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Invalid system configuration update.",
        code: "VALIDATION_ERROR",
      },
      { status: 400 }
    );
  }

  const changedKeys = Object.keys(parsed.data);
  if (changedKeys.length === 0) {
    return NextResponse.json(
      { error: "At least one configuration field must be provided.", code: "VALIDATION_ERROR" },
      { status: 400 }
    );
  }

  try {
    const updated = await updateSystemConfig(parsed.data, gate.user!.email);

    await recordAdminAudit({
      actorId: gate.user!.id,
      actorEmail: gate.user!.email,
      action: "update_system_config",
      targetType: "system_config",
      targetId: "default",
      summary: `Updated system config: ${changedKeys.join(", ")}`,
    });

    return NextResponse.json({ config: updated });
  } catch (err) {
    console.error("PATCH /api/admin/config error:", err);
    return NextResponse.json(
      { error: "Unable to update system configuration.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
