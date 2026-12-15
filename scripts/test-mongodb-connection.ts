import mongoose from "mongoose";
import { connectDB, disconnectDB, inspectMongoUri, sanitizeMongoError } from "../lib/db";

async function main() {
  console.log("=== StyleSense AI — MongoDB Atlas Connection Diagnostic ===");

  const rawUri = process.env.MONGODB_URI;
  const diag = inspectMongoUri(rawUri);

  console.log(`1. MONGODB_URI loaded:        ${diag.present ? "YES" : "NO"}`);
  if (!diag.present) {
    console.error("ERROR: MONGODB_URI is not set. Ensure .env.local exists and has MONGODB_URI.");
    process.exit(1);
  }

  console.log(`2. Scheme mongodb+srv://      ${diag.isSrv ? "OK" : "INVALID"}`);
  console.log(`3. Valid *.mongodb.net host:  ${diag.hasValidAtlasHost ? "OK" : "CHECK HOST"}`);
  console.log(`4. Single @ separator:        ${diag.hasSingleAtSeparator ? "OK" : "INVALID"}`);
  console.log(`5. URI database path:         ${diag.databaseName ?? "(omitted — will use 'stylesense')"}`);
  console.log(`6. URI query parameters:      ${diag.hasQueryParams ? "Present" : "Missing"}`);
  console.log(
    `7. Angle brackets (<>):       ${diag.hasAngleBracketPlaceholder ? "FOUND (INVALID)" : "None"}`
  );
  console.log(
    `8. Unencoded password chars:  ${diag.hasUnencodedPasswordChars ? "FOUND (INVALID)" : "None"}`
  );

  if (diag.warnings.length > 0) {
    console.log("\nURI Structural Warnings:");
    for (const w of diag.warnings) {
      console.log(`  - ${w}`);
    }
  }

  console.log("\nAttempting MongoDB Atlas connection & ping...");
  try {
    const conn = await connectDB();
    console.log("MongoDB Atlas connection successful.");

    const db = conn.connection.db;
    if (!db) {
      throw new Error("Database handle unavailable after connection.");
    }

    await db.admin().ping();
    console.log(`Database ping successful (active database: '${conn.connection.name}').`);

    const collections = await db.listCollections().toArray();
    console.log(
      `Harmless read successful (${collections.length} existing collection(s) visible in '${conn.connection.name}').`
    );

    // Isolated write/read/delete sanity check on dedicated temporary collection
    const tempCol = db.collection("_diagnostic_ping");
    const markerId = `diag-${Date.now()}`;
    await tempCol.insertOne({ _marker: markerId, createdAt: new Date() });
    const found = await tempCol.findOne({ _marker: markerId });
    await tempCol.deleteOne({ _marker: markerId });
    console.log(
      `Isolated read/write/delete test: ${found?._marker === markerId ? "OK" : "FAILED"} (cleaned up).`
    );

    await disconnectDB();
    console.log("Connection closed successfully.");
    process.exit(0);
  } catch (err) {
    console.error("\nCONNECTION FAILED (sanitized):", sanitizeMongoError(err, diag));
    await mongoose.disconnect().catch(() => {});
    process.exit(1);
  }
}

main();
