import assert from "node:assert/strict";

const BASE = process.env.TEST_BASE_URL || "http://127.0.0.1:3099";

async function run() {
  console.log(`=== HTTP INTEGRATION SMOKE TESTS (${BASE}) ===`);

  // 1. Public pages render 200 OK
  const publicRoutes = [
    "/",
    "/about",
    "/contact",
    "/privacy",
    "/terms",
    "/login",
    "/register",
    "/catalogue/hairstyles",
    "/catalogue/beards",
    "/salons",
    "/manifest.webmanifest",
  ];
  for (const route of publicRoutes) {
    const res = await fetch(`${BASE}${route}`);
    assert.equal(res.status, 200, `Expected 200 for ${route}, got ${res.status}`);
    if (route !== "/manifest.webmanifest") {
      const html = await res.text();
      assert.ok(html.includes("StyleSense AI"), `Expected StyleSense AI branding on ${route}`);
    }
    console.log(`  PASS  GET ${route} -> 200 OK`);
  }

  // 2. Protected routes redirect unauthenticated visitors AND fabricated session cookies to /login
  const protectedRoutes = [
    "/dashboard",
    "/onboarding",
    "/analyze",
    "/celebrities",
    "/assistant",
    "/routine",
    "/saved",
    "/history",
    "/settings",
    "/admin",
  ];
  for (const route of protectedRoutes) {
    const res = await fetch(`${BASE}${route}`, { redirect: "manual" });
    assert.ok(
      res.status === 307 || res.status === 302,
      `Expected redirect for ${route}, got ${res.status}`
    );
    const loc = res.headers.get("location") || "";
    assert.ok(loc.includes("/login"), `Expected redirect to /login for ${route}, got ${loc}`);
    console.log(`  PASS  GET ${route} (unauth) -> ${res.status} redirect to /login`);
  }

  // 2b. Fabricated session cookie MUST NOT authorize protected page access
  for (const route of ["/dashboard", "/admin", "/analyze"]) {
    const forged = await fetch(`${BASE}${route}`, {
      redirect: "manual",
      headers: {
        Cookie: "authjs.session-token=fabricated.invalid.jwt.cookie.value",
      },
    });
    assert.ok(
      forged.status === 307 || forged.status === 302,
      `Fabricated cookie bypassed ${route} with status ${forged.status}!`
    );
    const loc = forged.headers.get("location") || "";
    assert.ok(loc.includes("/login"), `Expected fabricated cookie on ${route} to redirect to /login, got ${loc}`);
    console.log(`  PASS  GET ${route} (fabricated session cookie) -> ${forged.status} redirect to /login`);
  }

  // 3. Protected API routes (including private image proxy) enforce 401 Unauthorized
  const protectedApis = [
    { method: "GET", path: "/api/profile" },
    { method: "GET", path: "/api/stats" },
    { method: "GET", path: "/api/history" },
    { method: "GET", path: "/api/saved" },
    { method: "GET", path: "/api/barber-cards" },
    { method: "PATCH", path: "/api/barber-cards/507f1f77bcf86cd799439011" },
    { method: "GET", path: "/api/analysis/507f1f77bcf86cd799439011/feedback" },
    { method: "POST", path: "/api/analysis/507f1f77bcf86cd799439011/feedback" },
    { method: "GET", path: "/api/consent" },
    { method: "GET", path: "/api/admin/overview" },
    { method: "GET", path: "/api/admin/health-probe" },
    { method: "POST", path: "/api/admin/health-probe" },
    { method: "GET", path: "/api/admin/config" },
    { method: "PATCH", path: "/api/admin/config" },
    { method: "GET", path: "/api/admin/styles" },
    { method: "GET", path: "/api/admin/celebrities" },
    { method: "GET", path: "/api/admin/salons" },
    { method: "POST", path: "/api/admin/salons/verify-links" },
    { method: "GET", path: "/api/admin/users" },
    { method: "GET", path: "/api/admin/barber-cards" },
    { method: "GET", path: "/api/admin/audit" },
    { method: "GET", path: "/api/admin/audit/export" },
    { method: "GET", path: "/api/admin/messages" },
    { method: "GET", path: "/api/images/session/507f1f77bcf86cd799439011" },
    { method: "GET", path: "/api/images/tryon/507f1f77bcf86cd799439011" },
    { method: "POST", path: "/api/uploads" },
    { method: "POST", path: "/api/recommendations" },
    { method: "POST", path: "/api/recommendations/beards" },
    { method: "POST", path: "/api/tryon" },
    { method: "POST", path: "/api/tryon/generate" },
    { method: "GET", path: "/api/tryon/lookbook" },
    { method: "POST", path: "/api/tryon/lookbook" },
    { method: "GET", path: "/api/tryon/capabilities" },
    { method: "GET", path: "/api/assistant" },
    { method: "POST", path: "/api/assistant" },
    { method: "DELETE", path: "/api/assistant" },
    { method: "GET", path: "/api/routine" },
    { method: "POST", path: "/api/routine" },
    { method: "POST", path: "/api/barber-cards/507f1f77bcf86cd799439011/share" },
    { method: "POST", path: "/api/internal/process-deletions" },
  ];
  for (const api of protectedApis) {
    const res = await fetch(`${BASE}${api.path}`, { method: api.method });
    assert.equal(res.status, 401, `Expected 401 for ${api.method} ${api.path}, got ${res.status}`);
    console.log(`  PASS  ${api.method} ${api.path} (unauth) -> 401`);
  }

  // 3b. Vercel Cron GET endpoint MUST reject unauthenticated / wrong bearer token calls
  const cronGetUnauth = await fetch(`${BASE}/api/internal/process-deletions`, {
    method: "GET",
  });
  assert.ok(
    cronGetUnauth.status === 401 || cronGetUnauth.status === 503,
    `Expected 401 or 503 for unauth GET /api/internal/process-deletions, got ${cronGetUnauth.status}`
  );
  console.log(`  PASS  GET /api/internal/process-deletions (unauth) -> ${cronGetUnauth.status}`);

  const cronGetBadToken = await fetch(`${BASE}/api/internal/process-deletions`, {
    method: "GET",
    headers: { Authorization: "Bearer invalid-cron-token" },
  });
  assert.ok(
    cronGetBadToken.status === 401 || cronGetBadToken.status === 503,
    `Expected 401 or 503 for invalid Bearer GET /api/internal/process-deletions, got ${cronGetBadToken.status}`
  );
  console.log(`  PASS  GET /api/internal/process-deletions (wrong secret) -> ${cronGetBadToken.status}`);

  // 4. Contact form rejects invalid payload with 400
  const badContact = await fetch(`${BASE}/api/contact`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "A", email: "not-an-email", subject: "x", message: "short" }),
  });
  assert.equal(badContact.status, 400);
  console.log("  PASS  POST /api/contact rejects invalid payload -> 400");

  // 5. Register rejects invalid payload with 400
  const badReg = await fetch(`${BASE}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "A", email: "bad", password: "123" }),
  });
  assert.equal(badReg.status, 400);
  console.log("  PASS  POST /api/auth/register rejects weak/invalid payload -> 400");

  // 6. Health Liveness & Readiness endpoints respond cleanly without leaking secrets
  const live1 = await fetch(`${BASE}/api/health/live`);
  assert.equal(live1.status, 200);
  const live1Json = await live1.json();
  assert.equal(live1Json.status, "alive");
  console.log("  PASS  GET /api/health/live -> 200 (status=alive)");

  const live2 = await fetch(`${BASE}/api/health?probe=live`);
  assert.equal(live2.status, 200);
  const live2Json = await live2.json();
  assert.equal(live2Json.status, "alive");
  console.log("  PASS  GET /api/health?probe=live -> 200 (status=alive)");

  const healthRes = await fetch(`${BASE}/api/health`);
  assert.ok(healthRes.status === 200 || healthRes.status === 503);
  const healthText = await healthRes.text();
  const healthData = JSON.parse(healthText);
  assert.ok("status" in healthData && "required" in healthData && "optional" in healthData);
  assert.ok(!healthText.includes("mongodb+srv://") && !healthText.includes("mongodb://"));
  console.log(`  PASS  GET /api/health -> ${healthRes.status} (status=${healthData.status}, no secrets exposed)`);

  // 7. Celebrity Lookbook API returns curated CC-licensed records
  const celebRes = await fetch(`${BASE}/api/celebrities`);
  assert.equal(celebRes.status, 200, `Expected 200 for GET /api/celebrities, got ${celebRes.status}`);
  const celebData = await celebRes.json();
  assert.ok(
    Array.isArray(celebData.celebrities) && celebData.celebrities.length >= 18,
    `Expected >= 18 celebrities from GET /api/celebrities, got ${celebData.celebrities?.length}`
  );
  console.log(`  PASS  GET /api/celebrities -> 200 (${celebData.celebrities.length} curated looks)`);

  // 8. Pakistan Salon Directory API returns >= 14 verified salons
  const salonRes = await fetch(`${BASE}/api/salons`);
  assert.equal(salonRes.status, 200, `Expected 200 for GET /api/salons, got ${salonRes.status}`);
  const salonData = await salonRes.json();
  assert.ok(
    Array.isArray(salonData.salons) && salonData.salons.length >= 14,
    `Expected >= 14 Pakistan salons from GET /api/salons, got ${salonData.salons?.length}`
  );
  console.log(`  PASS  GET /api/salons -> 200 (${salonData.salons.length} verified Pakistan salons)`);

  console.log("\nAll HTTP integration smoke tests passed!");
}

run().catch((err) => {
  console.error("Smoke Test Failed:", err);
  process.exit(1);
});
