/**
 * Adds the first Super Admin of a deployed environment.
 *   ADMIN_EMAIL, ADMIN_NAME, and (local sign-in only) ADMIN_PASSWORD come from the environment.
 */
import { PASSWORD_MIN, userCreateSchema } from "@tricult/shared";
import { hashPassword } from "../auth/password";
import { loadConfig } from "../config";
import { createPrisma } from "./prisma";

async function main() {
  const config = loadConfig();
  const input = userCreateSchema.parse({
    email: process.env.ADMIN_EMAIL,
    name: process.env.ADMIN_NAME,
    roles: ["SUPER_ADMIN"],
    password: process.env.ADMIN_PASSWORD || undefined,
  });
  const local = config.AUTH_MODE === "local";
  if (local && !input.password) {
    throw new Error(`Set ADMIN_PASSWORD (at least ${PASSWORD_MIN} characters).`);
  }
  const db = createPrisma(config.DATABASE_URL);
  try {
    await db.adminUser.create({
      data: {
        email: input.email,
        name: input.name,
        roles: input.roles,
        passwordHash: local ? await hashPassword(input.password!) : null,
      },
    });
    console.log(`Super Admin created: ${input.email}`);
  } finally {
    await db.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
