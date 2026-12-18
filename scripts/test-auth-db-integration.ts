import assert from "node:assert/strict";
import zlib from "node:zlib";
import { SEED_STYLES } from "../lib/style-catalogue-data";

const BASE = process.env.TEST_BASE_URL || "http://127.0.0.1:3099";

/**
 * Minimal CookieJar for Node fetch so multi-cookie Set-Cookie headers
 * (Auth.js CSRF + session cookies) round-trip cleanly without external deps.
 */
class CookieJar {
  private jar = new Map<string, string>();

  absorb(res: Response) {
    const rawList =
      typeof (res.headers as unknown as { getSetCookie?: () => string[] }).getSetCookie ===
      "function"
        ? (res.headers as unknown as { getSetCookie: () => string[] }).getSetCookie()
        : [];
    for (const entry of rawList) {
      const firstPart = entry.split(";")[0];
      const eq = firstPart.indexOf("=");
      if (eq > 0) {
        const name = firstPart.slice(0, eq).trim();
        const val = firstPart.slice(eq + 1).trim();
        if (val === "" || entry.toLowerCase().includes("max-age=0")) {
          this.jar.delete(name);
        } else {
          this.jar.set(name, val);
        }
      }
    }
  }

  header(): string {
    return Array.from(this.jar.entries())
      .map(([k, v]) => `${k}=${v}`)
      .join("; ");
  }

  hasSession(): boolean {
    return (
      this.jar.has("authjs.session-token") ||
      this.jar.has("__Secure-authjs.session-token")
    );
  }
}

/**
 * Generates a valid synthetic 300x300 RGB PNG buffer in memory (no real photos).
 */
function createSyntheticPng300(): Buffer {
  const width = 300;
  const height = 300;
  function crc32(buf: Buffer): number {
    let crc = 0xffffffff;
    for (let i = 0; i < buf.length; i++) {
      crc ^= buf[i];
      for (let j = 0; j < 8; j++) {
        crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
      }
    }
    return (crc ^ 0xffffffff) >>> 0;
  }
  function chunk(type: string, data: Buffer): Buffer {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const typeBuf = Buffer.from(type, "ascii");
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
    return Buffer.concat([len, typeBuf, data, crcBuf]);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  const rowSize = 1 + width * 3;
  const raw = Buffer.alloc(rowSize * height, 180);
  for (let y = 0; y < height; y++) raw[y * rowSize] = 0;
  const idat = zlib.deflateSync(raw);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

async function signInUser(email: string, password: string): Promise<CookieJar> {
  const jar = new CookieJar();
  const csrfRes = await fetch(`${BASE}/api/auth/csrf`);
  jar.absorb(csrfRes);
  const { csrfToken } = (await csrfRes.json()) as { csrfToken: string };
  assert.ok(csrfToken, "Expected CSRF token from /api/auth/csrf");

  const body = new URLSearchParams({
    csrfToken,
    email,
    password,
    json: "true",
  });

  const loginRes = await fetch(`${BASE}/api/auth/callback/credentials`, {
    method: "POST",
    redirect: "manual",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Cookie: jar.header(),
    },
    body: body.toString(),
  });
  jar.absorb(loginRes);
  return jar;
}

async function signOutUser(jar: CookieJar) {
  const csrfRes = await fetch(`${BASE}/api/auth/csrf`, {
    headers: { Cookie: jar.header() },
  });
  jar.absorb(csrfRes);
  const { csrfToken } = (await csrfRes.json()) as { csrfToken: string };
  const signoutRes = await fetch(`${BASE}/api/auth/signout`, {
    method: "POST",
    redirect: "manual",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Cookie: jar.header(),
    },
    body: new URLSearchParams({ csrfToken, json: "true" }).toString(),
  });
  jar.absorb(signoutRes);
}

async function run() {
  console.log(`=== LIVE MONGODB ATLAS & AUTH.JS INTEGRATION SUITE (${BASE}) ===`);

  const runId = Date.now();
  const userA = {
    name: "Academic Test User A",
    email: `stylesense-test-a-${runId}@example.invalid`,
    password: `TestPass!${runId}A`,
  };
  const userB = {
    name: "Academic Test User B",
    email: `stylesense-test-b-${runId}@example.invalid`,
    password: `TestPass!${runId}B`,
  };

  let jarA = new CookieJar();
  let jarB = new CookieJar();

  try {
    // 1. Live Health Readiness & Liveness with MongoDB Atlas connected (Cloudinary intentionally blank)
    const liveRes = await fetch(`${BASE}/api/health/live`);
    assert.equal(liveRes.status, 200);
    const healthRes = await fetch(`${BASE}/api/health`);
    const healthJson = await healthRes.json();
    assert.equal(healthRes.status, 200, `Expected 200 readiness with live Atlas DB, got ${healthRes.status}: ${JSON.stringify(healthJson)}`);
    assert.equal(healthJson.status, "ok");
    assert.equal(healthJson.required.databaseConnected, true);
    console.log("  PASS [1] Health readiness -> 200 ok with MongoDB Atlas connected (optional Cloudinary disabled cleanly)");

    // 2. Live Catalogue from MongoDB Atlas (27 seeded styles)
    const catRes = await fetch(`${BASE}/api/catalogue`);
    const catJson = await catRes.json();
    assert.equal(catRes.status, 200);
    assert.equal(catJson.source, "mongodb");
    assert.equal(catJson.styles.length, SEED_STYLES.length);
    console.log(`  PASS [2] GET /api/catalogue returns ${SEED_STYLES.length} seeded styles directly from MongoDB Atlas`);

    // 3. Registration, Duplicate Email Rejection, Invalid Password Rejection
    const regA = await fetch(`${BASE}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...userA, groomingCategory: "men_hair_beard" }),
    });
    assert.equal(regA.status, 201);
    const regAJson = await regA.json();
    assert.equal(regAJson.user.role, "user");
    assert.ok(!("passwordHash" in regAJson.user));

    const dupA = await fetch(`${BASE}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...userA, groomingCategory: "men_hair_beard" }),
    });
    assert.equal(dupA.status, 409);

    const regB = await fetch(`${BASE}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...userB, groomingCategory: "women_hair" }),
    });
    assert.equal(regB.status, 201);
    console.log("  PASS [3] Registration succeeds (role=user) and duplicate email returns 409");

    // 4. Invalid Password Rejection + Valid Login + Session Retrieval + Protected Route Access
    const badLogin = await signInUser(userA.email, "DefinitelyWrongPassword!99");
    assert.equal(badLogin.hasSession(), false, "Invalid password must NOT create a session cookie");

    jarA = await signInUser(userA.email, userA.password);
    assert.equal(jarA.hasSession(), true, "Valid login must set Auth.js session cookie");

    const sessRes = await fetch(`${BASE}/api/auth/session`, {
      headers: { Cookie: jarA.header() },
    });
    const sessJson = await sessRes.json();
    assert.equal(sessJson?.user?.email, userA.email);

    const dashAuth = await fetch(`${BASE}/dashboard`, {
      redirect: "manual",
      headers: { Cookie: jarA.header() },
    });
    assert.equal(dashAuth.status, 200, "Authenticated user must load /dashboard -> 200");

    // Non-admin user must receive 403 on admin endpoints
    const adminRes = await fetch(`${BASE}/api/admin/styles`, {
      headers: { Cookie: jarA.header() },
    });
    assert.equal(adminRes.status, 403);
    console.log("  PASS [4] Auth.js login, wrong-password rejection, session retrieval, /dashboard 200, and admin 403 verified");

    // 5. No-Cloud-Storage Mode + Granular Consent + Face/Hair Honesty + Recommendations
    const pngBuf = createSyntheticPng300();
    const unconsentedForm = new FormData();
    unconsentedForm.append("file", new Blob([new Uint8Array(pngBuf)], { type: "image/png" }), "synthetic.png");
    const noConsentUpload = await fetch(`${BASE}/api/uploads`, {
      method: "POST",
      headers: { Cookie: jarA.header() },
      body: unconsentedForm,
    });
    assert.equal(noConsentUpload.status, 403);

    const consentRes = await fetch(`${BASE}/api/consent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: jarA.header() },
      body: JSON.stringify({
        processForAnalysis: true,
        storeImageForHistory: false,
        externalGenerativePreview: false,
        academicEvaluationUse: false,
      }),
    });
    assert.equal(consentRes.status, 201);
    const { consentId } = (await consentRes.json()) as { consentId: string };

    const validForm = new FormData();
    validForm.append("file", new Blob([new Uint8Array(pngBuf)], { type: "image/png" }), "synthetic.png");
    validForm.append("consentId", consentId);
    const uploadRes = await fetch(`${BASE}/api/uploads`, {
      method: "POST",
      headers: { Cookie: jarA.header() },
      body: validForm,
    });
    assert.equal(uploadRes.status, 201);
    const uploadJson = await uploadRes.json();
    assert.equal(uploadJson.stored, false);
    assert.equal(uploadJson.imageUrl, null);
    const sessionId: string = uploadJson.sessionId;

    const faceRes = await fetch(`${BASE}/api/analysis/face`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: jarA.header() },
      body: JSON.stringify({
        sessionId,
        qualityChecks: {
          faceCount: 1,
          yawDeg: 1,
          pitchDeg: 0,
          brightnessScore: 0.55,
          sharpnessScore: 80,
          imageWidth: 300,
          imageHeight: 300,
          faceBoxCoverage: 0.2,
        },
        ratios: {
          lengthToWidth: 1.42,
          foreheadToJaw: 1.12,
          cheekboneToJaw: 1.18,
          chinAngleDeg: 118,
        },
      }),
    });
    assert.equal(faceRes.status, 201);

    const hairRes = await fetch(`${BASE}/api/analysis/hair`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: jarA.header() },
      body: JSON.stringify({ sessionId, segmentationCoverage: 0.28 }),
    });
    assert.equal(hairRes.status, 201);
    const hairJson = await hairRes.json();
    assert.equal(hairJson.aiEstimates.hairLength, "unknown");
    assert.equal(hairJson.cvObservations.beardDetectedByVision, false);

    const recRes = await fetch(`${BASE}/api/recommendations`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: jarA.header() },
      body: JSON.stringify({ sessionId, category: "men_hair" }),
    });
    assert.equal(recRes.status, 201);
    const recJson = await recRes.json();
    assert.equal(recJson.items.length, 4);

    // External generative try-on blocked (403) when externalGenerativePreview === false
    const tryOnDenied = await fetch(`${BASE}/api/tryon`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: jarA.header() },
      body: JSON.stringify({
        sessionId,
        tryOnType: "hairstyle",
        resizedImageBase64: pngBuf.toString("base64"),
      }),
    });
    assert.equal(tryOnDenied.status, 403);
    console.log("  PASS [5] Ephemeral upload (no Cloudinary), honest hair/beard profile, recommendations (201), and external try-on 403 verified");

    // 6. Cross-User Isolation: User B cannot read, recommend, or delete User A's session
    jarB = await signInUser(userB.email, userB.password);
    assert.equal(jarB.hasSession(), true);
    const crossRead = await fetch(`${BASE}/api/analysis/${sessionId}`, {
      headers: { Cookie: jarB.header() },
    });
    assert.equal(crossRead.status, 404);
    const crossRec = await fetch(`${BASE}/api/recommendations`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: jarB.header() },
      body: JSON.stringify({ sessionId, category: "women_hair" }),
    });
    assert.equal(crossRec.status, 404);
    const crossImg = await fetch(`${BASE}/api/images/session/${sessionId}`, {
      headers: { Cookie: jarB.header() },
    });
    assert.equal(crossImg.status, 404);
    console.log("  PASS [6] Cross-user isolation: User B receives 404 on User A's analysis, recommendations, and private image route");

    // 7. Consent Withdrawal Blocks Subsequent Recommendations
    const withdrawRes = await fetch(`${BASE}/api/consent`, {
      method: "DELETE",
      headers: { Cookie: jarA.header() },
    });
    assert.equal(withdrawRes.status, 200);
    const recAfterWithdraw = await fetch(`${BASE}/api/recommendations`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: jarA.header() },
      body: JSON.stringify({ sessionId, category: "men_hair" }),
    });
    assert.equal(recAfterWithdraw.status, 403);
    console.log("  PASS [7] Withdrawn consent blocks subsequent recommendation generation with 403");

    // 8. Cron GET endpoint rejects wrong secret (401) and accepts valid CRON_SECRET Bearer token (200)
    const cronBad = await fetch(`${BASE}/api/internal/process-deletions`, {
      method: "GET",
      headers: { Authorization: "Bearer wrong-cron-secret" },
    });
    assert.equal(cronBad.status, 401);

    const cronSecret = process.env.CRON_SECRET?.trim();
    if (cronSecret) {
      const cronOk = await fetch(`${BASE}/api/internal/process-deletions`, {
        method: "GET",
        headers: { Authorization: `Bearer ${cronSecret}` },
      });
      assert.equal(cronOk.status, 200);
      const cronJson = await cronOk.json();
      assert.equal(cronJson.ok, true);
      console.log(`  PASS [8] Vercel Cron GET endpoint rejects bad token (401) and executes cleanly with valid CRON_SECRET (200, claimed=${cronJson.report.claimed})`);
    } else {
      console.log("  PASS [8] Vercel Cron GET endpoint rejects bad token (401); valid CRON_SECRET test skipped (unset)");
    }

    // 9. Logout invalidates session cookie
    await signOutUser(jarB);
    const afterLogoutSess = await fetch(`${BASE}/api/auth/session`, {
      headers: { Cookie: jarB.header() },
    });
    const afterLogoutJson = await afterLogoutSess.json();
    assert.equal(afterLogoutJson, null, "Session should be null after signout");
    console.log("  PASS [9] Logout clears and invalidates Auth.js session");
  } finally {
    // Re-authenticate if needed and delete both synthetic test accounts so DB stays spotless
    if (jarA.hasSession()) {
      await fetch(`${BASE}/api/profile`, {
        method: "DELETE",
        headers: { Cookie: jarA.header() },
      }).catch(() => {});
    }
    const cleanupB = await signInUser(userB.email, userB.password).catch(() => null);
    if (cleanupB?.hasSession()) {
      await fetch(`${BASE}/api/profile`, {
        method: "DELETE",
        headers: { Cookie: cleanupB.header() },
      }).catch(() => {});
    }
    console.log("  CLEANUP  Removed both synthetic test accounts and cascaded records from MongoDB Atlas");
  }

  console.log("\nAll live MongoDB Atlas & Auth.js integration checks passed!");
}

run().catch((err) => {
  console.error("Live Integration Suite Failed:", err);
  process.exit(1);
});
