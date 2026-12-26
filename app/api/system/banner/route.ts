import { NextResponse } from "next/server";
import { getSystemConfig } from "@/lib/system-config";

export const runtime = "nodejs";

export async function GET() {
  const cfg = await getSystemConfig();
  return NextResponse.json({
    maintenanceBannerEnabled: cfg.maintenanceBannerEnabled,
    maintenanceBannerSeverity: cfg.maintenanceBannerSeverity,
    maintenanceBannerText: cfg.maintenanceBannerText,
  });
}
