import { connectDB, disconnectDB, sanitizeMongoError, inspectMongoUri } from "../lib/db";
import { Style } from "../models/Style";
import { SEED_STYLES } from "../lib/style-catalogue-data";

async function seed() {
  const diag = inspectMongoUri(process.env.MONGODB_URI);
  if (!diag.present) {
    console.error("ERROR: MONGODB_URI is not set in environment.");
    process.exit(1);
  }

  const conn = await connectDB();
  let inserted = 0;
  let updatedOrSkipped = 0;

  for (const style of SEED_STYLES) {
    const existing = await Style.findOne({ slug: style.slug }).select("_id").lean();
    await Style.findOneAndUpdate(
      { slug: style.slug },
      { $set: style },
      { upsert: true, new: true }
    );
    if (existing) {
      updatedOrSkipped += 1;
    } else {
      inserted += 1;
    }
  }

  const totalCount = await Style.countDocuments();
  console.log(
    `Database '${conn.connection.name}' collection 'styles': inserted=${inserted}, updated/verified=${updatedOrSkipped}, total=${totalCount}.`
  );
  await disconnectDB();
}

seed().catch(async (err) => {
  const diag = inspectMongoUri(process.env.MONGODB_URI);
  console.error("Seeding failed:", sanitizeMongoError(err, diag));
  await disconnectDB().catch(() => {});
  process.exit(1);
});
