import "dotenv/config";
import { prisma } from "../src/database/prisma.js";
import { hashPassword } from "../src/utils/password.js";

async function main() {
  const username = process.env.INITIAL_USER_USERNAME?.trim().toLowerCase();
  const firstName = process.env.INITIAL_USER_FIRST_NAME?.trim();
  const lastName = process.env.INITIAL_USER_LAST_NAME?.trim() || null;
  const password = process.env.INITIAL_USER_PASSWORD;

  if (!username || !firstName || !password) {
    throw new Error("INITIAL_USER_USERNAME, INITIAL_USER_FIRST_NAME and INITIAL_USER_PASSWORD are required.");
  }

  if (!/^\d{4}$/.test(password)) {
    throw new Error("INITIAL_USER_PASSWORD must contain exactly four digits.");
  }

  const existing = await prisma.user.findUnique({ where: { username } });
  if (existing) {
    console.log(`User '${username}' already exists; nothing changed.`);
    return;
  }

  const passwordHash = await hashPassword(password);

  const user = await prisma.user.create({
    data: {
      username,
      firstName,
      lastName,
      passwordHash,
    },
    select: { id: true, username: true, firstName: true, lastName: true },
  });

  console.log("Initial user created:", user);
}

main()
  .catch((error) => {
    console.error("User seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
