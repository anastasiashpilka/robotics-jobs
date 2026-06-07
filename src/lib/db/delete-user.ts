import "dotenv/config";
import { drizzle } from "drizzle-orm/neon-http";
import { neon } from "@neondatabase/serverless";
import { eq } from "drizzle-orm";
import { users, accounts } from "./schema";

const EMAIL = process.env.DELETE_EMAIL ?? "anastasia.shpilka06@gmail.com";

async function main() {
  const sql = neon(process.env.DATABASE_URL!);
  const db = drizzle(sql);

  const [user] = await db.select({ id: users.id }).from(users).where(eq(users.email, EMAIL)).limit(1);

  if (!user) {
    console.log(`No user found with email: ${EMAIL}`);
    process.exit(0);
  }

  await db.delete(accounts).where(eq(accounts.userId, user.id));
  await db.delete(users).where(eq(users.id, user.id));

  console.log(`Deleted user ${EMAIL} (id: ${user.id})`);
}

main();
