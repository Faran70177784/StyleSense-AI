import bcrypt from "bcryptjs";
import { connectDB } from "../lib/db";
import { User } from "../models/User";
import { UserPreference } from "../models/UserPreference";

async function seedAdmin() {
  const email = (process.env.ADMIN_EMAIL || "alifaransyed@gmail.com").trim().toLowerCase();
  const password = process.env.ADMIN_SEED_PASSWORD;

  if (!password || password.length < 8) {
    console.error(
      "ERROR: ADMIN_SEED_PASSWORD environment variable (min 8 characters) is required to seed the administrator account."
    );
    process.exit(1);
  }

  await connectDB();
  const passwordHash = await bcrypt.hash(password, 12);

  const user = await User.findOneAndUpdate(
    { email },
    {
      $set: {
        name: "Syed Faran Ali",
        email,
        passwordHash,
        role: "admin",
        status: "active",
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  await UserPreference.findOneAndUpdate(
    { userId: user._id },
    {
      $setOnInsert: {
        userId: user._id,
        groomingCategory: "men_hair_beard",
        genderFocus: "all",
        maintenanceLevel: "medium",
        styleVibe: "modern",
        beardPreference: "open",
      },
    },
    { upsert: true }
  );

  console.log(
    `Admin account ready: ${user.email} (role=${user.role}, status=${user.status}, name="${user.name}")`
  );
  process.exit(0);
}

seedAdmin().catch((err) => {
  console.error("Admin seed failed:", err instanceof Error ? err.message : "unknown error");
  process.exit(1);
});
