import bcrypt from "bcryptjs";
import { z } from "zod";
import { connectDatabase, disconnectDatabase } from "../src/db/mongoose";
import { env } from "../src/config/env";
import { logger } from "../src/config/logger";
import { User } from "../src/modules/users/user.model";

const inputSchema = z.object({
  name: z.string().trim().min(2),
  email: z.email(),
  password: z.string().min(14).regex(/[a-z]/).regex(/[A-Z]/).regex(/\d/)
});

async function run(): Promise<void> {
  const input = inputSchema.parse({
    name: env.INITIAL_ADMIN_NAME,
    email: env.INITIAL_ADMIN_EMAIL,
    password: env.INITIAL_ADMIN_PASSWORD
  });
  await connectDatabase();
  if (await User.exists({ email: input.email.toLowerCase() })) {
    throw new Error("A user with INITIAL_ADMIN_EMAIL already exists");
  }
  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await User.create({
    fullName: input.name,
    email: input.email,
    passwordHash,
    role: "SUPER_ADMIN"
  });
  logger.info({ userId: user.id, email: user.email }, "Initial super admin created");
}

void run()
  .then(disconnectDatabase)
  .catch(async (error) => {
    logger.error({ err: error }, "Admin creation failed");
    await disconnectDatabase().catch(() => undefined);
    process.exitCode = 1;
  });
