import dotenv from "dotenv";
import { ObjectId } from "mongodb";
import { z } from "zod";

dotenv.config({ path: ".env.local" });

async function createAdmin() {
  const input = z.object({
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().email().max(254),
    password: z.string()
      .min(6)
      .max(128)
      .regex(/[a-z]/)
      .regex(/[A-Z]/),
  }).safeParse({
    name: process.env.ADMIN_BOOTSTRAP_NAME,
    email: process.env.ADMIN_BOOTSTRAP_EMAIL,
    password: process.env.ADMIN_BOOTSTRAP_PASSWORD,
  });
  if (!input.success) {
    throw new Error("Set a valid ADMIN_BOOTSTRAP_NAME, ADMIN_BOOTSTRAP_EMAIL, and ADMIN_BOOTSTRAP_PASSWORD in the local environment.");
  }
  const { name, email, password } = input.data;
  const normalizedEmail = email.toLowerCase();
  const { getAuth } = await import("../src/lib/auth");
  const { getMongoClient, getMongoDatabase } = await import("../src/lib/mongodb");

  const client = getMongoClient();
  let database: ReturnType<typeof getMongoDatabase> | undefined;
  let bootstrapSessionUserId: string | undefined;
  try {
    await client.connect();
    database = getMongoDatabase();
    const users = database.collection<Record<string, unknown> & { _id: ObjectId }>("users");
    const adminCount = await users.countDocuments({ role: "admin" });
    if (adminCount > 0) {
      throw new Error("An administrator already exists. Use the existing admin account to manage access.");
    }

    const auth = getAuth();
    const existing = await users.findOne({ email: normalizedEmail });
    let userId: string;

    if (existing) {
      if (existing.role !== "user" || existing.isBanned !== false) {
        throw new Error("The requested account must be an active buyer account before it can be promoted.");
      }

      const verified = await auth.api.signInEmail({
        body: { email: normalizedEmail, password, rememberMe: false },
      });
      if (verified.user.id !== String(existing._id)) {
        throw new Error("The account credentials could not be verified.");
      }
      userId = verified.user.id;
      bootstrapSessionUserId = userId;
    } else {
      const created = await auth.api.signUpEmail({
        body: { name, email: normalizedEmail, password },
      });
      userId = created.user.id;
      bootstrapSessionUserId = userId;
    }

    const promotion = await users.updateOne(
      { _id: new ObjectId(userId), role: "user", isBanned: false },
      { $set: { role: "admin", sellerStatus: "none", isBanned: false } },
    );
    if (promotion.matchedCount !== 1) {
      throw new Error("The account changed during setup and was not promoted. Review its status before retrying.");
    }

    console.info("Administrator account provisioned. Sign in again to start a fresh session.");
  } finally {
    if (database && bootstrapSessionUserId) {
      await database.collection("sessions").deleteMany({ userId: new ObjectId(bootstrapSessionUserId) });
    }
    await client.close();
  }
}

createAdmin().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "Unexpected setup error.";
  console.error(`Administrator setup failed: ${message}`);
  process.exitCode = 1;
});
