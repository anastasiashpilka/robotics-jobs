/**
 * Run: npx tsx scripts/fix-ats-slugs.ts
 *
 * Clears ATS slugs that are confirmed broken (404 from the ATS API).
 * Re-add correct slugs once you find them via the company's careers page.
 */
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { companies } from "../src/lib/db/schema";
import { eq } from "drizzle-orm";
import * as dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

const db = drizzle(neon(process.env.DATABASE_URL!));

const FIXES: Array<{
  slug: string;
  set: Partial<{ leverSlug: null; greenhouseSlug: null; ashbySlug: null }>;
  reason: string;
}> = [
  {
    slug: "figure-ai",
    set: { leverSlug: null },
    reason: "lever/figure-ai → 404. Check figure.ai/careers for real ATS.",
  },
  {
    slug: "agility-robotics",
    set: { leverSlug: null },
    reason: "lever/agility-robotics → 404. Check agilityrobotics.com/careers.",
  },
  {
    slug: "nuro",
    set: { leverSlug: null },
    reason: "lever/nuro → 404. Nuro may have paused hiring or switched ATS.",
  },
];

async function run() {
  for (const fix of FIXES) {
    const [updated] = await db
      .update(companies)
      .set(fix.set)
      .where(eq(companies.slug, fix.slug))
      .returning({ name: companies.name });

    if (updated) {
      console.log(`✓ ${updated.name}: ${fix.reason}`);
    } else {
      console.log(`✗ ${fix.slug}: company not found in DB`);
    }
  }
  console.log("\nDone. Run npm run db:studio to verify, then add correct slugs.");
  process.exit(0);
}

run().catch((e) => { console.error(e); process.exit(1); });
