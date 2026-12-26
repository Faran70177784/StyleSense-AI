import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { requireAdmin } from "../lib/admin-auth";
import { validateAdminUserGovernanceChange } from "../lib/admin-users-guard";
import { SystemConfigPatchSchema } from "../lib/system-config";

function scanDirForHardcodedAdminSecrets(dir: string, hits: string[]) {
  const skip = new Set(["node_modules", ".next", ".git", "demo-output"]);
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (skip.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      scanDirForHardcodedAdminSecrets(full, hits);
    } else if (/\.(ts|tsx|js|mjs|json|md)$/.test(entry.name) && !entry.name.startsWith(".env")) {
      const content = fs.readFileSync(full, "utf8");
      if (/ADMIN_SEED_PASSWORD\s*=\s*["']?[^\s"'$]{4,}/i.test(content)) {
        hits.push(full);
      }
    }
  }
}

async function run() {
  console.log("=== ADMIN CONSOLE RBAC, GOVERNANCE & CONFIG TEST SUITE ===");

  // 1. Auth-Before-JSON RBAC via requireAdmin()
  const unauth = await requireAdmin({
    getSessionUser: async () => null,
  });
  assert.ok(unauth.error, "Expected error for unauthenticated request");
  assert.equal(unauth.error.status, 401);

  const stdUser = await requireAdmin({
    getSessionUser: async () => ({
      id: "507f1f77bcf86cd799439011",
      name: "Regular User",
      email: "user@example.test",
      role: "user",
      status: "active",
    }),
    lookupLiveUser: async () => ({
      role: "user",
      status: "active",
      email: "user@example.test",
      name: "Regular User",
    }),
  });
  assert.ok(stdUser.error, "Expected error for non-admin user");
  assert.equal(stdUser.error.status, 403);

  const suspendedAdmin = await requireAdmin({
    getSessionUser: async () => ({
      id: "507f1f77bcf86cd799439012",
      name: "Suspended Admin",
      email: "admin@example.test",
      role: "admin",
      status: "active",
    }),
    lookupLiveUser: async () => ({
      role: "admin",
      status: "suspended",
      email: "admin@example.test",
      name: "Suspended Admin",
    }),
  });
  assert.ok(suspendedAdmin.error, "Expected error for suspended admin");
  assert.equal(suspendedAdmin.error.status, 403);

  const activeAdmin = await requireAdmin({
    getSessionUser: async () => ({
      id: "507f1f77bcf86cd799439013",
      name: "Syed Faran Ali",
      email: "alifaransyed@gmail.com",
      role: "admin",
      status: "active",
    }),
    lookupLiveUser: async () => ({
      role: "admin",
      status: "active",
      email: "alifaransyed@gmail.com",
      name: "Syed Faran Ali",
    }),
  });
  assert.equal(activeAdmin.error, undefined);
  assert.equal(activeAdmin.user?.role, "admin");
  console.log("  PASS [1] RBAC requireAdmin enforces 401 (unauth), 403 (user/suspended), and allows active admin");

  // 2. SystemConfig Zod bounds, allowNewRegistrations, severity & strict schema validation
  assert.ok(
    SystemConfigPatchSchema.safeParse({
      enableFluxTryOn: true,
      enableAssistant: true,
      allowNewRegistrations: false,
      tryOnDailyQuota: 10,
      assistantDailyQuota: 50,
      maintenanceBannerEnabled: true,
      maintenanceBannerSeverity: "warning",
      maintenanceBannerText: "Scheduled maintenance window.",
    }).success
  );
  assert.ok(SystemConfigPatchSchema.safeParse({ resetDefaults: true }).success);
  assert.ok(!SystemConfigPatchSchema.safeParse({ maintenanceBannerSeverity: "critical" }).success);
  assert.ok(!SystemConfigPatchSchema.safeParse({ tryOnDailyQuota: 0 }).success);
  assert.ok(!SystemConfigPatchSchema.safeParse({ tryOnDailyQuota: 51 }).success);
  assert.ok(!SystemConfigPatchSchema.safeParse({ assistantDailyQuota: 4 }).success);
  assert.ok(!SystemConfigPatchSchema.safeParse({ assistantDailyQuota: 201 }).success);
  assert.ok(!SystemConfigPatchSchema.safeParse({ unknownField: true }).success);
  console.log("  PASS [2] SystemConfig Zod schema enforces quota bounds, allowNewRegistrations, banner severity & resetDefaults");

  // 3. Self-demotion, self-suspension & last-admin lock protection
  const selfDemote = validateAdminUserGovernanceChange({
    actorUserId: "admin-1",
    targetUserId: "admin-1",
    targetCurrentRole: "admin",
    targetCurrentStatus: "active",
    nextRole: "user",
    activeAdminCount: 2,
  });
  assert.equal(selfDemote.ok, false);
  assert.equal(selfDemote.code, "SELF_DEMOTION_BLOCKED");

  const selfSuspend = validateAdminUserGovernanceChange({
    actorUserId: "admin-1",
    targetUserId: "admin-1",
    targetCurrentRole: "admin",
    targetCurrentStatus: "active",
    nextStatus: "suspended",
    activeAdminCount: 2,
  });
  assert.equal(selfSuspend.ok, false);
  assert.equal(selfSuspend.code, "SELF_SUSPENSION_BLOCKED");

  const lastAdminLock = validateAdminUserGovernanceChange({
    actorUserId: "admin-2",
    targetUserId: "admin-1",
    targetCurrentRole: "admin",
    targetCurrentStatus: "active",
    nextRole: "user",
    activeAdminCount: 1,
  });
  assert.equal(lastAdminLock.ok, false);
  assert.equal(lastAdminLock.code, "LAST_ADMIN_LOCKED");

  const validDemoteOther = validateAdminUserGovernanceChange({
    actorUserId: "admin-1",
    targetUserId: "admin-2",
    targetCurrentRole: "admin",
    targetCurrentStatus: "active",
    nextRole: "user",
    activeAdminCount: 2,
  });
  assert.equal(validDemoteOther.ok, true);
  console.log("  PASS [3] Self-demotion, self-suspension & last-admin lock protections verified");

  // 4. Static check: zero hardcoded admin passwords in repository source files
  const secretHits: string[] = [];
  scanDirForHardcodedAdminSecrets(process.cwd(), secretHits);
  assert.equal(
    secretHits.length,
    0,
    `Hardcoded ADMIN_SEED_PASSWORD detected in: ${secretHits.join(", ")}`
  );
  const seedScript = fs.readFileSync(path.join(process.cwd(), "scripts", "seed-admin.ts"), "utf8");
  assert.ok(seedScript.includes("process.env.ADMIN_SEED_PASSWORD"));
  console.log("  PASS [4] Static secret audit: 0 hardcoded admin passwords in repository");

  // 5. Verify all /api/admin/** route files call requireAdmin() before req.json()
  const adminApiDir = path.join(process.cwd(), "app", "api", "admin");
  const routeFiles: string[] = [];
  const walk = (d: string) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const f = path.join(d, e.name);
      if (e.isDirectory()) walk(f);
      else if (e.name === "route.ts") routeFiles.push(f);
    }
  };
  walk(adminApiDir);
  assert.ok(routeFiles.length >= 11, `Expected >= 11 admin route files, got ${routeFiles.length}`);
  for (const rf of routeFiles) {
    const src = fs.readFileSync(rf, "utf8");
    assert.ok(src.includes("requireAdmin("), `Admin route missing requireAdmin(): ${rf}`);
    const reqAdminIdx = src.indexOf("requireAdmin(");
    const reqJsonIdx = src.indexOf("req.json(");
    if (reqJsonIdx !== -1) {
      assert.ok(reqAdminIdx < reqJsonIdx, `Auth-before-JSON violated in ${rf}`);
    }
    // Verify no admin route ever selects or exports passwordHash
    assert.equal(src.includes("passwordHash"), false, `passwordHash reference detected in admin route: ${rf}`);
  }
  console.log(`  PASS [5] All ${routeFiles.length} /api/admin/** routes enforce requireAdmin() before req.json() and never expose passwordHash`);

  // 6. Verify allowNewRegistrations guard is enforced in POST /api/auth/register
  const registerSrc = fs.readFileSync(path.join(process.cwd(), "app", "api", "auth", "register", "route.ts"), "utf8");
  assert.ok(registerSrc.includes("allowNewRegistrations"), "Missing allowNewRegistrations check in register route");
  assert.ok(registerSrc.includes("REGISTRATIONS_DISABLED"), "Missing REGISTRATIONS_DISABLED code in register route");
  console.log("  PASS [6] Registration route enforces SystemConfig.allowNewRegistrations guard (403 REGISTRATIONS_DISABLED)");

  console.log("\nALL ADMIN RBAC, GOVERNANCE & CONFIG TESTS PASSED!");
}

run().catch((err) => {
  console.error("Admin Test Failed:", err);
  process.exit(1);
});
