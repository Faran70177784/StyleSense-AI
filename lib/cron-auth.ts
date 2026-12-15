import crypto from "node:crypto";

/**
 * Constant-time verification of Vercel Cron / scheduler Bearer token.
 * Rejects missing, empty, or mismatched secrets without leaking the configured value.
 */
export function verifyCronBearerToken(
  authorizationHeader: string | null | undefined,
  configuredSecret: string | null | undefined
): { ok: true } | { ok: false; status: 401 | 503; code: "CRON_NOT_CONFIGURED" | "UNAUTHORIZED" } {
  const secret = configuredSecret?.trim();
  if (!secret) {
    return { ok: false, status: 503, code: "CRON_NOT_CONFIGURED" };
  }

  const expected = `Bearer ${secret}`;
  const provided = authorizationHeader ?? "";

  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { ok: false, status: 401, code: "UNAUTHORIZED" };
  }

  return { ok: true };
}
