import { connectDB } from "@/lib/db";
import { ensureSalonsSeeded } from "@/lib/salons-seed";

async function main() {
  await connectDB();
  const res = await ensureSalonsSeeded();
  console.log(`Pakistan Salon Directory seed complete: inserted=${res.inserted}, total=${res.total}`);
  process.exit(0);
}

main().catch((err) => {
  console.error("Failed to seed Pakistan salons:", err);
  process.exit(1);
});
