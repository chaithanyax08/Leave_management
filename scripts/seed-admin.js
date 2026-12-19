import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "../server/db.js";
import { createInitialAdmin } from "../server/store.js";

const seedSchema = z.object({
  SEED_ADMIN_NAME: z.string().trim().min(2).max(100),
  SEED_ADMIN_EMAIL: z.string().trim().email().max(254),
  SEED_ADMIN_PASSWORD: z.string().min(12).max(72),
});

async function seedAdmin() {
  try {
    const data = seedSchema.parse(process.env);
    const user = await createInitialAdmin(
      { name: data.SEED_ADMIN_NAME, email: data.SEED_ADMIN_EMAIL.toLowerCase() },
      await bcrypt.hash(data.SEED_ADMIN_PASSWORD, 12),
    );
    console.log(`Created initial administrator account for ${user.email}.`);
  } finally {
    await db.terminate();
  }
}

seedAdmin().catch((error) => {
  console.error("Administrator seeding failed:", error);
  process.exitCode = 1;
});
