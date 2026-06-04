import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { companies, jobs } from "./schema";
import * as dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

const sql = neon(process.env.DATABASE_URL!);
const db = drizzle(sql);

async function seed() {
  console.log("Clearing existing data...");
  await db.delete(jobs);
  await db.delete(companies);

  console.log("Seeding companies...");

  const insertedCompanies = await db
    .insert(companies)
    .values([
      {
        name: "Boston Dynamics",
        slug: "boston-dynamics",
        logoUrl: "https://t0.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://bostondynamics.com&size=128",
        website: "https://www.bostondynamics.com",
        description:
          "Boston Dynamics builds advanced robots with unprecedented mobility, dexterity and intelligence. Known for Spot, Atlas, and Stretch robots.",
        headquarters: "Waltham, MA",
        sizeRange: "201-1000",
        foundedYear: 1992,
        categories: ["humanoid", "industrial", "logistics"],
        isFeatured: true,
        greenhouseSlug: "bostondynamics",
      },
      {
        name: "Figure AI",
        slug: "figure-ai",
        logoUrl: "https://t0.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://figure.ai&size=128",
        website: "https://www.figure.ai",
        description:
          "Figure is building general purpose humanoid robots designed to perform unsafe, undesirable, and repetitive tasks. Backed by OpenAI, Microsoft, and NVIDIA.",
        headquarters: "Sunnyvale, CA",
        sizeRange: "51-200",
        foundedYear: 2022,
        categories: ["humanoid"],
        isFeatured: true,
        // Figure AI does not use Lever — check figure.ai/careers for correct ATS slug
      },
      {
        name: "Waymo",
        slug: "waymo",
        logoUrl: "https://t0.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://waymo.com&size=128",
        website: "https://waymo.com",
        description:
          "Waymo is an autonomous driving technology company with a mission to make it safe and easy for people and things to move around.",
        headquarters: "Mountain View, CA",
        sizeRange: "1000+",
        foundedYear: 2009,
        categories: ["autonomous-vehicles"],
        isFeatured: true,
        greenhouseSlug: "waymo",
      },
      {
        name: "Agility Robotics",
        slug: "agility-robotics",
        logoUrl: "https://t0.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://agilityrobotics.com&size=128",
        website: "https://agilityrobotics.com",
        description:
          "Agility Robotics creates robots for real-world work alongside people. Digit is their bipedal humanoid robot designed for logistics and manufacturing.",
        headquarters: "Corvallis, OR",
        sizeRange: "51-200",
        foundedYear: 2015,
        categories: ["humanoid", "logistics"],
        isFeatured: true,
        // Agility Robotics left Lever — check agilityrobotics.com/careers for correct ATS slug
      },
      {
        name: "Apptronik",
        slug: "apptronik",
        logoUrl: "https://t0.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://apptronik.com&size=128",
        website: "https://apptronik.com",
        description:
          "Apptronik is building general-purpose humanoid robots (Apollo) for commercial applications in manufacturing, logistics, and retail. Partner of NASA and Google.",
        headquarters: "Austin, TX",
        sizeRange: "51-200",
        foundedYear: 2016,
        categories: ["humanoid", "industrial"],
        isFeatured: false,
        ashbySlug: "apptronik",
      },
      {
        name: "Locus Robotics",
        slug: "locus-robotics",
        logoUrl: "https://t0.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://locusrobotics.com&size=128",
        website: "https://locusrobotics.com",
        description:
          "Locus Robotics delivers industry-leading warehouse automation solutions. Their LocusBot robots work collaboratively with human workers to optimize fulfillment.",
        headquarters: "Wilmington, MA",
        sizeRange: "201-1000",
        foundedYear: 2014,
        categories: ["logistics"],
        isFeatured: false,
        greenhouseSlug: "locusrobotics",
      },
      {
        name: "Nuro",
        slug: "nuro",
        logoUrl: "https://t0.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://nuro.ai&size=128",
        website: "https://nuro.ai",
        description:
          "Nuro is pioneering autonomous delivery with custom-built, self-driving vehicles. Backed by SoftBank, Google, and T. Rowe Price.",
        headquarters: "Mountain View, CA",
        sizeRange: "201-1000",
        foundedYear: 2016,
        categories: ["autonomous-vehicles", "logistics"],
        isFeatured: false,
        // Nuro may have paused hiring or switched ATS — check nuro.ai/careers
      },
      {
        name: "Universal Robots",
        slug: "universal-robots",
        logoUrl: "https://t0.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://universal-robots.com&size=128",
        website: "https://www.universal-robots.com",
        description:
          "Universal Robots is the world's leading manufacturer of collaborative robots (cobots). Their lightweight, flexible robot arms are deployed in thousands of facilities worldwide.",
        headquarters: "Odense, Denmark",
        sizeRange: "1000+",
        foundedYear: 2005,
        categories: ["industrial"],
        isFeatured: false,
        ashbySlug: "universal-robots",
      },
      // ── Additional companies with verified ATS presence ──────────────
      {
        name: "Skydio",
        slug: "skydio",
        logoUrl: "https://t0.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://skydio.com&size=128",
        website: "https://www.skydio.com",
        description:
          "Skydio builds autonomous drones powered by AI. Their drones navigate complex environments without a pilot using onboard computer vision.",
        headquarters: "Redwood City, CA",
        sizeRange: "201-1000",
        foundedYear: 2014,
        categories: ["drone", "autonomous-vehicles"],
        isFeatured: false,
        greenhouseSlug: "skydio",
      },
      {
        name: "Aurora Innovation",
        slug: "aurora-innovation",
        logoUrl: "https://t0.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://aurora.tech&size=128",
        website: "https://aurora.tech",
        description:
          "Aurora develops the Aurora Driver, a self-driving system designed to deliver the benefits of autonomous technology safely and efficiently.",
        headquarters: "Pittsburgh, PA",
        sizeRange: "1000+",
        foundedYear: 2017,
        categories: ["autonomous-vehicles"],
        isFeatured: false,
        greenhouseSlug: "aurora",
      },
      {
        name: "Joby Aviation",
        slug: "joby-aviation",
        logoUrl: "https://t0.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://jobyaviation.com&size=128",
        website: "https://www.jobyaviation.com",
        description:
          "Joby Aviation is developing an electric vertical take-off and landing (eVTOL) aircraft to offer air taxi services as part of a sustainable future.",
        headquarters: "Santa Cruz, CA",
        sizeRange: "1000+",
        foundedYear: 2009,
        categories: ["drone", "autonomous-vehicles"],
        isFeatured: false,
        greenhouseSlug: "jobyaviation",
      },
      {
        name: "Anduril Industries",
        slug: "anduril-industries",
        logoUrl: "https://t0.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://anduril.com&size=128",
        website: "https://www.anduril.com",
        description:
          "Anduril builds autonomous systems and AI-powered defense technology including autonomous aircraft, underwater vehicles, and sensing systems.",
        headquarters: "Costa Mesa, CA",
        sizeRange: "1000+",
        foundedYear: 2017,
        categories: ["drone", "autonomous-vehicles", "industrial"],
        isFeatured: false,
        greenhouseSlug: "anduril",
      },
      {
        name: "Motional",
        slug: "motional",
        logoUrl: "https://t0.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://motional.com&size=128",
        website: "https://motional.com",
        description:
          "Motional is making driverless vehicles a safe, reliable, and accessible reality. A Hyundai and Aptiv joint venture.",
        headquarters: "Boston, MA",
        sizeRange: "201-1000",
        foundedYear: 2020,
        categories: ["autonomous-vehicles"],
        isFeatured: false,
        greenhouseSlug: "motional",
      },
      {
        name: "Sarcos Technology and Robotics",
        slug: "sarcos",
        logoUrl: "https://t0.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://sarcos.com&size=128",
        website: "https://www.sarcos.com",
        description:
          "Sarcos designs, develops, and manufactures a broad range of dexterous robotic systems for industrial use, focused on full-body exoskeletons.",
        headquarters: "Salt Lake City, UT",
        sizeRange: "51-200",
        foundedYear: 1983,
        categories: ["industrial", "humanoid"],
        isFeatured: false,
        greenhouseSlug: "sarcos",
      },
    ])
    .returning();

  console.log(`Inserted ${insertedCompanies.length} ATS-anchor companies.`);
  console.log(
    "Seed complete. These are ATS configuration entries (Greenhouse/Lever/Ashby slugs)."
  );
  console.log(
    "Trigger /api/sync to pull real jobs. JSearch + Adzuna will auto-create additional companies."
  );
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
