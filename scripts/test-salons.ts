import assert from "node:assert/strict";
import { connectDB } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { recordAdminAudit } from "@/lib/admin-audit";
import {
  checkSalonUrlReachability,
  ensureSalonsSeeded,
  isSafeHttpsUrl,
  SalonApplySchema,
  VERIFIED_PAKISTAN_SALONS,
} from "@/lib/salons-seed";
import { AdminAuditLog } from "@/models/AdminAuditLog";
import { SalonPartner } from "@/models/SalonPartner";

async function run() {
  console.log("=== PAKISTAN SALONS & BOOKING BRIDGE TEST SUITE (v4.5) ===");

  // 1. Seed data integrity & HTTPS URL validation
  assert.ok(
    VERIFIED_PAKISTAN_SALONS.length >= 14,
    `Expected >= 14 verified Pakistan salons, got ${VERIFIED_PAKISTAN_SALONS.length}`
  );
  const slugs = new Set<string>();
  for (const s of VERIFIED_PAKISTAN_SALONS) {
    assert.ok(!slugs.has(s.slug), `Duplicate salon slug: ${s.slug}`);
    slugs.add(s.slug);
    assert.ok(isSafeHttpsUrl(s.bookingUrl), `Invalid https bookingUrl for ${s.name}: ${s.bookingUrl}`);
  }
  console.log(`  PASS  Seed catalog integrity (${VERIFIED_PAKISTAN_SALONS.length} unique verified https:// Pakistan salons)`);

  // 2. Reject javascript: / data: / http: URLs in public partner application schema
  const xssApply = SalonApplySchema.safeParse({
    name: "Malicious Salon",
    city: "Lahore",
    area: "Gulberg",
    address: "123 Test St",
    category: "mens",
    bookingType: "direct_web",
    bookingUrl: "javascript:alert(1)",
    specialties: ["Fade & Taper"],
  });
  assert.equal(xssApply.success, false, "SalonApplySchema must reject javascript: URLs");

  const httpApply = SalonApplySchema.safeParse({
    name: "Insecure Salon",
    city: "Karachi",
    area: "Clifton",
    address: "456 Test Rd",
    category: "womens",
    bookingType: "direct_web",
    bookingUrl: "http://example.com/book",
    specialties: ["Keratin & Color"],
  });
  assert.equal(httpApply.success, false, "SalonApplySchema must reject non-https URLs");
  console.log("  PASS  SalonApplySchema rejects javascript: and http: URLs cleanly");

  // 3. Admin RBAC gate verification (401 unauth, 403 standard user, ok admin)
  const unauthGate = await requireAdmin({ getSessionUser: async () => null });
  assert.equal(unauthGate.error?.status, 401, "Expected 401 for unauthenticated admin salon call");

  const userGate = await requireAdmin({
    getSessionUser: async () => ({
      id: "507f1f77bcf86cd799439011",
      name: "Standard User",
      email: "user@example.test",
      role: "user",
      status: "active",
    }),
    lookupLiveUser: async () => ({
      role: "user",
      status: "active",
      email: "user@example.test",
      name: "Standard User",
    }),
  });
  assert.equal(userGate.error?.status, 403, "Expected 403 for standard user admin salon call");

  const adminGate = await requireAdmin({
    getSessionUser: async () => ({
      id: "507f1f77bcf86cd799439012",
      name: "Admin User",
      email: "admin@example.test",
      role: "admin",
      status: "active",
    }),
    lookupLiveUser: async () => ({
      role: "admin",
      status: "active",
      email: "admin@example.test",
      name: "Admin User",
    }),
  });
  assert.equal(adminGate.error, undefined);
  assert.equal(adminGate.user?.role, "admin");
  console.log("  PASS  Admin RBAC gate enforces 401 unauth / 403 non-admin / allow admin");

  // 4. MongoDB additive seeding, city/category filtering & outbound click tracking
  await connectDB();
  const seedRes = await ensureSalonsSeeded();
  assert.ok(seedRes.total >= 14, `Expected >= 14 salons in MongoDB, got ${seedRes.total}`);

  const lahoreMens = await SalonPartner.find({
    status: "approved",
    city: "Lahore",
    category: { $in: ["mens", "unisex"] },
  }).lean();
  assert.ok(lahoreMens.length >= 3, "Expected >= 3 approved Lahore men's/unisex salons");

  const karachiApproved = await SalonPartner.find({ status: "approved", city: "Karachi" }).lean();
  assert.ok(karachiApproved.length >= 2, "Expected >= 2 approved Karachi salons");

  // Outbound click atomic increment + rollback on a seeded record
  const sampleSalon = lahoreMens[0];
  const beforeClicks = sampleSalon.outboundClicks ?? 0;
  const incDoc = await SalonPartner.findByIdAndUpdate(
    sampleSalon._id,
    { $inc: { outboundClicks: 1 } },
    { new: true }
  ).lean();
  assert.equal(incDoc?.outboundClicks, beforeClicks + 1, "Expected outboundClicks to increment by 1");
  await SalonPartner.findByIdAndUpdate(sampleSalon._id, { $inc: { outboundClicks: -1 } });
  console.log(`  PASS  MongoDB seed (${seedRes.total} salons), city/category filters & atomic click tracking verified`);

  // 5. Pending partner submission lifecycle -> hidden publicly -> admin approve -> audit log -> cleanup
  const testSlug = `qa-synthetic-salon-${Date.now()}`;
  const validApp = SalonApplySchema.parse({
    name: "QA Synthetic Grooming Studio",
    city: "Islamabad",
    area: "F-7 Markaz",
    address: "Plot 10, F-7 Markaz, Islamabad",
    category: "mens",
    bookingType: "direct_web",
    bookingUrl: "https://houseofsalons.pk/book",
    specialties: ["Fade & Taper", "Beard Sculpting"],
    submittedByEmail: "qa.salon@example.test",
  });

  const pendingDoc = await SalonPartner.create({
    ...validApp,
    slug: testSlug,
    status: "pending",
    isVerified: false,
    isFeatured: false,
  });

  let auditId: string | null = null;
  try {
    const publicHitBefore = await SalonPartner.findOne({ slug: testSlug, status: "approved" }).lean();
    assert.equal(publicHitBefore, null, "Pending salon must NOT appear in approved public directory");

    await SalonPartner.findByIdAndUpdate(pendingDoc._id, {
      $set: { status: "approved", isVerified: true },
    });
    const publicHitAfter = await SalonPartner.findOne({ slug: testSlug, status: "approved" }).lean();
    assert.ok(publicHitAfter, "Approved salon must appear in public directory");

    auditId = await recordAdminAudit({
      actorEmail: "qa.admin@example.test",
      action: "approve_salon_partner",
      targetType: "salon",
      targetId: pendingDoc._id.toString(),
      summary: "QA test approval of synthetic salon",
      changesSummary: "status: pending -> approved",
    });
    assert.ok(auditId, "Expected AdminAuditLog entry for salon approval");
    console.log("  PASS  Partner pending -> approved lifecycle & AdminAuditLog verified");
  } finally {
    await SalonPartner.findByIdAndDelete(pendingDoc._id);
    if (auditId) {
      await AdminAuditLog.findByIdAndDelete(auditId);
    }
  }

  // 6. Live HTTP reachability spot-check across 3 major Pakistani booking URLs
  const liveSample = VERIFIED_PAKISTAN_SALONS.slice(0, 3).map((s, idx) => ({
    id: String(idx),
    slug: s.slug,
    name: s.name,
    bookingUrl: s.bookingUrl,
  }));
  const checks = await Promise.all(liveSample.map((item) => checkSalonUrlReachability(item, 8000)));
  const okCount = checks.filter((c) => c.ok).length;
  assert.ok(okCount >= 2, `Expected live Pakistan booking URLs to be reachable, got ${okCount}/3`);
  console.log(`  PASS  Live HTTP reachability spot-check (${okCount}/3 reachable)`);

  console.log("\nAll Pakistan Salons & Booking Bridge tests passed!");
  process.exit(0);
}

run().catch((err) => {
  console.error("Salon Test Failed:", err);
  process.exit(1);
});
