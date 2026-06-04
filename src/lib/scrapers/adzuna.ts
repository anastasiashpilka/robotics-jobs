import { db } from "@/lib/db";
import { jobs } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import {
  makeJobSlug,
  inferExperienceLevel,
  inferTags,
  inferCategories,
} from "./shared";
import { upsertCompanyFromJob } from "./company-utils";

// All Adzuna-supported countries with robotics industries
// Total API calls per sync: 16 countries × 3 queries × 1 page = 48 calls
const COUNTRIES = [
  "us", // United States
  "gb", // United Kingdom
  "de", // Germany
  "ca", // Canada
  "au", // Australia
  "fr", // France
  "nl", // Netherlands
  "sg", // Singapore
  "in", // India
  "pl", // Poland
  "it", // Italy
  "at", // Austria
  "br", // Brazil
  "nz", // New Zealand
  "za", // South Africa
  "mx", // Mexico
];

const QUERIES = [
  "robotics engineer",
  "autonomous systems engineer",
  "robot software engineer",
];

interface AdzunaJob {
  id: string;
  title: string;
  description: string;
  company: { display_name: string };
  location: { display_name: string };
  salary_min?: number;
  salary_max?: number;
  contract_time?: string;
  contract_type?: string;
  redirect_url: string;
  created: string;
}

interface AdzunaResponse {
  results: AdzunaJob[];
  count: number;
}

async function fetchAdzunaJobs(
  country: string,
  query: string
): Promise<AdzunaJob[]> {
  const appId = process.env.ADZUNA_APP_ID;
  const appKey = process.env.ADZUNA_APP_KEY;
  if (!appId || !appKey) return [];

  const url = new URL(`https://api.adzuna.com/v1/api/jobs/${country}/search/1`);
  url.searchParams.set("app_id", appId);
  url.searchParams.set("app_key", appKey);
  url.searchParams.set("what", query);
  url.searchParams.set("results_per_page", "50");
  url.searchParams.set("sort_by", "date");
  url.searchParams.set("content-type", "application/json");

  try {
    const res = await fetch(url.toString(), { next: { revalidate: 0 } });
    if (!res.ok) {
      console.warn(`Adzuna [${country}] "${query}" → ${res.status}`);
      return [];
    }
    const data: AdzunaResponse = await res.json();
    return data.results ?? [];
  } catch (err) {
    console.warn(`Adzuna [${country}] "${query}" failed:`, err);
    return [];
  }
}

function mapEmploymentType(job: AdzunaJob): string {
  if (job.contract_type === "contract") return "contract";
  if (job.contract_time === "part_time") return "part-time";
  return "full-time";
}

export async function scrapeAdzuna(): Promise<{
  added: number;
  updated: number;
}> {
  // Collect across all countries and queries, deduplicate by job id
  const seen = new Map<string, AdzunaJob>();

  for (const country of COUNTRIES) {
    for (const query of QUERIES) {
      const results = await fetchAdzunaJobs(country, query);
      for (const job of results) {
        if (!seen.has(job.id)) seen.set(job.id, job);
      }
    }
  }

  console.log(`[adzuna] Fetched ${seen.size} unique jobs across ${COUNTRIES.length} countries (${COUNTRIES.join(", ")})`);

  // Load existing adzuna external IDs
  const existing = await db
    .select({ id: jobs.id, externalId: jobs.externalId })
    .from(jobs)
    .where(eq(jobs.source, "adzuna"));

  const existingMap = new Map(
    existing
      .filter((e): e is { id: string; externalId: string } => e.externalId !== null)
      .map((e) => [e.externalId, e.id])
  );

  let added = 0;
  let updated = 0;

  for (const job of seen.values()) {
    if (!job.redirect_url || !job.company.display_name) continue;

    const tags = inferTags(job.title, job.description);
    const categories = inferCategories(job.title);
    const location = job.location.display_name;
    const isRemote =
      location.toLowerCase().includes("remote") ||
      job.title.toLowerCase().includes("remote");
    const salaryMin = job.salary_min ? Math.round(job.salary_min) : null;
    const salaryMax = job.salary_max ? Math.round(job.salary_max) : null;
    const postedAt = new Date(job.created);

    if (existingMap.has(job.id)) {
      await db
        .update(jobs)
        .set({
          title: job.title,
          description: job.description,
          location,
          isRemote,
          salaryMin,
          salaryMax,
          tags,
          categories,
          applyUrl: job.redirect_url,
          isActive: true,
          postedAt,
        })
        .where(eq(jobs.id, existingMap.get(job.id)!));
      updated++;
    } else {
      const companyId = await upsertCompanyFromJob({
        name: job.company.display_name,
        headquarters: isRemote ? null : location,
      });

      await db.insert(jobs).values({
        slug: makeJobSlug(job.title, job.company.display_name),
        title: job.title,
        companyId,
        description: job.description,
        location,
        isRemote,
        salaryMin,
        salaryMax,
        experienceLevel: inferExperienceLevel(job.title),
        employmentType: mapEmploymentType(job),
        categories,
        tags,
        source: "adzuna",
        sourceUrl: `https://api.adzuna.com/v1/api/jobs/search?what=${encodeURIComponent(job.title)}`,
        externalId: job.id,
        applyUrl: job.redirect_url,
        isActive: true,
        postedAt,
      });
      added++;
    }
  }

  return { added, updated };
}
