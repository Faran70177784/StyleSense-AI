import { connectDB, disconnectDB, sanitizeMongoError } from "../lib/db";
import { processPendingDeletions } from "../lib/deletion-queue";

async function main() {
  await connectDB();
  const report = await processPendingDeletions({ batchSize: 50 });
  console.log("PendingDeletion worker completed:", JSON.stringify(report));
  await disconnectDB();
  process.exit(0);
}

main().catch(async (err) => {
  console.error("PendingDeletion worker failed:", sanitizeMongoError(err));
  await disconnectDB().catch(() => {});
  process.exit(1);
});
