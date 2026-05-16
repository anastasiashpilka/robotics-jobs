/**
 * Run: npx tsx scripts/add-companies.ts
 *
 * Adds new ATS-anchor companies to an existing database without clearing data.
 * Safe to run multiple times — uses ON CONFLICT DO NOTHING on the slug.
 */
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { companies } from "../src/lib/db/schema";
import { sql } from "drizzle-orm";
import * as dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

const db = drizzle(neon(process.env.DATABASE_URL!));

const NEW_COMPANIES: (typeof companies.$inferInsert)[] = [
  // ── Autonomous Vehicles ──────────────────────────────────────────────────
  {
    name: "Zoox",
    slug: "zoox",
    logoUrl: "https://img.logo.dev/zoox.com",
    website: "https://zoox.com",
    description:
      "Zoox (Amazon subsidiary) is developing a fully autonomous, purpose-built robotaxi with bidirectional driving and no steering wheel.",
    headquarters: "Foster City, CA",
    sizeRange: "1000+",
    foundedYear: 2014,
    categories: ["autonomous-vehicles"],
    isFeatured: false,
    greenhouseSlug: "zoox",
  },
  {
    name: "Cruise",
    slug: "cruise",
    logoUrl: "https://img.logo.dev/getcruise.com",
    website: "https://getcruise.com",
    description:
      "Cruise (GM subsidiary) builds self-driving vehicles for urban environments, with a focus on safety and accessibility.",
    headquarters: "San Francisco, CA",
    sizeRange: "1000+",
    foundedYear: 2013,
    categories: ["autonomous-vehicles"],
    isFeatured: false,
    greenhouseSlug: "getcruise",
  },
  {
    name: "Kodiak Robotics",
    slug: "kodiak-robotics",
    logoUrl: "https://img.logo.dev/kodiak.ai",
    website: "https://kodiak.ai",
    description:
      "Kodiak Robotics develops autonomous long-haul trucking technology, focusing on highway driving for freight logistics.",
    headquarters: "Mountain View, CA",
    sizeRange: "51-200",
    foundedYear: 2018,
    categories: ["autonomous-vehicles", "logistics"],
    isFeatured: false,
    greenhouseSlug: "kodiak",
  },
  {
    name: "May Mobility",
    slug: "may-mobility",
    logoUrl: "https://img.logo.dev/maymobility.com",
    website: "https://maymobility.com",
    description:
      "May Mobility deploys autonomous shuttle services in cities, using a multi-policy decision making approach to handle complex driving environments.",
    headquarters: "Ann Arbor, MI",
    sizeRange: "201-1000",
    foundedYear: 2017,
    categories: ["autonomous-vehicles"],
    isFeatured: false,
    greenhouseSlug: "maymobility",
  },
  {
    name: "Gatik",
    slug: "gatik",
    logoUrl: "https://img.logo.dev/gatik.ai",
    website: "https://gatik.ai",
    description:
      "Gatik specializes in autonomous middle-mile logistics with light commercial vehicles, serving Walmart, Kroger, and other major retailers.",
    headquarters: "Palo Alto, CA",
    sizeRange: "201-1000",
    foundedYear: 2019,
    categories: ["autonomous-vehicles", "logistics"],
    isFeatured: false,
    greenhouseSlug: "gatik",
  },
  // ── Defense & Aerial Autonomy ────────────────────────────────────────────
  {
    name: "Shield AI",
    slug: "shield-ai",
    logoUrl: "https://img.logo.dev/shield.ai",
    website: "https://shield.ai",
    description:
      "Shield AI builds AI pilots and intelligent systems for defense applications, including the Hivemind AI that flies aircraft without GPS or comms.",
    headquarters: "San Diego, CA",
    sizeRange: "201-1000",
    foundedYear: 2015,
    categories: ["drone", "autonomous-vehicles"],
    isFeatured: false,
    greenhouseSlug: "shieldai",
  },
  {
    name: "Zipline",
    slug: "zipline",
    logoUrl: "https://img.logo.dev/flyzipline.com",
    website: "https://flyzipline.com",
    description:
      "Zipline operates the world's largest automated delivery system, delivering medical supplies, food, and packages via autonomous drones.",
    headquarters: "South San Francisco, CA",
    sizeRange: "201-1000",
    foundedYear: 2014,
    categories: ["drone", "logistics"],
    isFeatured: false,
    greenhouseSlug: "flyzipline",
  },
  {
    name: "Archer Aviation",
    slug: "archer-aviation",
    logoUrl: "https://img.logo.dev/archer.com",
    website: "https://archer.com",
    description:
      "Archer Aviation is developing the Midnight eVTOL aircraft for urban air mobility, targeting routes in major metropolitan areas.",
    headquarters: "San Jose, CA",
    sizeRange: "201-1000",
    foundedYear: 2018,
    categories: ["drone", "autonomous-vehicles"],
    isFeatured: false,
    greenhouseSlug: "archeraircraft",
  },
  // ── Warehouse & Industrial Automation ────────────────────────────────────
  {
    name: "Covariant",
    slug: "covariant",
    logoUrl: "https://img.logo.dev/covariant.ai",
    website: "https://covariant.ai",
    description:
      "Covariant builds AI-powered robotic picking systems for warehouses and fulfillment centers using universal robot learning.",
    headquarters: "Emeryville, CA",
    sizeRange: "51-200",
    foundedYear: 2017,
    categories: ["logistics", "industrial"],
    isFeatured: false,
    greenhouseSlug: "covariant",
  },
  {
    name: "Berkshire Grey",
    slug: "berkshire-grey",
    logoUrl: "https://img.logo.dev/berkshiregrey.com",
    website: "https://berkshiregrey.com",
    description:
      "Berkshire Grey develops AI-powered robotic solutions for retail, e-commerce, and logistics, specializing in intelligent pick-and-pack automation.",
    headquarters: "Bedford, MA",
    sizeRange: "201-1000",
    foundedYear: 2013,
    categories: ["logistics", "industrial"],
    isFeatured: false,
    greenhouseSlug: "berkshiregrey",
  },
  {
    name: "Symbotic",
    slug: "symbotic",
    logoUrl: "https://img.logo.dev/symbotic.com",
    website: "https://symbotic.com",
    description:
      "Symbotic transforms supply chain operations with AI-powered robotics that autonomously store, retrieve, and deliver products in warehouses.",
    headquarters: "Wilmington, MA",
    sizeRange: "1000+",
    foundedYear: 2007,
    categories: ["logistics", "industrial"],
    isFeatured: false,
    greenhouseSlug: "symbotic",
  },
  {
    name: "Dexterity",
    slug: "dexterity",
    logoUrl: "https://img.logo.dev/dexterity.ai",
    website: "https://dexterity.ai",
    description:
      "Dexterity builds AI-powered robots for warehouse automation that handle unstructured tasks like depalletizing, sorting, and packing.",
    headquarters: "Redwood City, CA",
    sizeRange: "201-1000",
    foundedYear: 2017,
    categories: ["logistics", "industrial"],
    isFeatured: false,
    greenhouseSlug: "dexterity",
  },
  {
    name: "Nimble Robotics",
    slug: "nimble-robotics",
    logoUrl: "https://img.logo.dev/nimble.ai",
    website: "https://nimble.ai",
    description:
      "Nimble Robotics is automating fulfillment centers with AI-powered robotic picking, combining machine learning with dexterous manipulation.",
    headquarters: "San Francisco, CA",
    sizeRange: "51-200",
    foundedYear: 2018,
    categories: ["logistics"],
    isFeatured: false,
    greenhouseSlug: "nimblerobotics",
  },
  // ── Lidar / Sensing ──────────────────────────────────────────────────────
  {
    name: "Luminar Technologies",
    slug: "luminar-technologies",
    logoUrl: "https://img.logo.dev/luminartech.com",
    website: "https://luminartech.com",
    description:
      "Luminar develops lidar sensors and perception software for autonomous vehicles and advanced driver assistance systems (ADAS).",
    headquarters: "Orlando, FL",
    sizeRange: "201-1000",
    foundedYear: 2012,
    categories: ["autonomous-vehicles", "hardware"],
    isFeatured: false,
    greenhouseSlug: "luminar",
  },
  // ── Space & Advanced Manufacturing ───────────────────────────────────────
  {
    name: "Relativity Space",
    slug: "relativity-space",
    logoUrl: "https://img.logo.dev/relativityspace.com",
    website: "https://relativityspace.com",
    description:
      "Relativity Space 3D prints entire rockets using proprietary Stargate metal printers and autonomous robotic systems.",
    headquarters: "Long Beach, CA",
    sizeRange: "201-1000",
    foundedYear: 2015,
    categories: ["industrial"],
    isFeatured: false,
    greenhouseSlug: "relativityspace",
  },
];

async function run() {
  console.log(`Adding ${NEW_COMPANIES.length} companies (skipping existing slugs)...\n`);

  let added = 0;
  let skipped = 0;

  for (const company of NEW_COMPANIES) {
    const result = await db
      .insert(companies)
      .values(company)
      .onConflictDoNothing({ target: companies.slug })
      .returning({ name: companies.name });

    if (result.length > 0) {
      console.log(`  ✓ Added: ${company.name} (${company.greenhouseSlug ? `greenhouse:${company.greenhouseSlug}` : company.leverSlug ? `lever:${company.leverSlug}` : company.ashbySlug ? `ashby:${company.ashbySlug}` : "no ATS"})`);
      added++;
    } else {
      console.log(`  · Skipped (already exists): ${company.name}`);
      skipped++;
    }
  }

  console.log(`\nDone. Added: ${added}, Skipped: ${skipped}`);
  console.log("Run npm run dev then trigger /api/sync to pull jobs from new companies.");
  process.exit(0);
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
