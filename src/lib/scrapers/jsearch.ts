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

const QUERIES = [
  "robotics engineer",
  "ROS2 software engineer",
  "autonomous vehicles software engineer",
  "robot software engineer",
  "SLAM perception engineer",
  "computer vision engineer robotics",
  "motion planning engineer robotics",
  "mechatronics engineer automation",
  "drone autonomous systems engineer",
  "humanoid robot engineer",
  "embedded systems firmware robotics",
  "reinforcement learning robotics engineer",
];

interface JSearchJob {
  job_id: string;
  employer_name: string;
  employer_logo: string | null;
  employer_website: string | null;
  job_title: string;
  job_description: string;
  job_city: string | null;
  job_state: string | null;
  job_country: string | null;
  job_is_remote: boolean;
  job_min_salary: number | null;
  job_max_salary: number | null;
  job_salary_currency: string | null;
  job_salary_period: string | null;
  job_apply_link: string;
  job_posted_at_datetime_utc: string | null;
}

interface JSearchResponse {
  status: string;
  data: JSearchJob[];
}

async function fetchJSearchJobs(query: string): Promise<JSearchJob[]> {
  const apiKey = process.env.JSEARCH_API_KEY;
  if (!apiKey) return [];

  const url = new URL("https://jsearch.p.rapidapi.com/search");
  url.searchParams.set("query", query);
  url.searchParams.set("num_pages", "2");
  url.searchParams.set("date_posted", "month"); // only recent postings

  try {
    const res = await fetch(url.toString(), {
      headers: {
        "X-RapidAPI-Key": apiKey,
        "X-RapidAPI-Host": "jsearch.p.rapidapi.com",
      },
      next: { revalidate: 0 },
    });
    if (!res.ok) {
      console.warn(`JSearch: query "${query}" returned ${res.status}`);
      return [];
    }
    const data: JSearchResponse = await res.json();
    return data.data ?? [];
  } catch (err) {
    console.warn(`JSearch: failed for query "${query}":`, err);
    return [];
  }
}

const COUNTRY_NAMES: Record<string, string> = {
  US: "United States", PL: "Poland", DE: "Germany", GB: "United Kingdom",
  FR: "France", NL: "Netherlands", CA: "Canada", AU: "Australia",
  IN: "India", SG: "Singapore", SE: "Sweden", IT: "Italy", ES: "Spain",
  AT: "Austria", CH: "Switzerland", BE: "Belgium", NO: "Norway",
  DK: "Denmark", FI: "Finland", CZ: "Czech Republic", JP: "Japan",
  KR: "South Korea", CN: "China", IL: "Israel", BR: "Brazil",
  MX: "Mexico", NZ: "New Zealand", ZA: "South Africa", RU: "Russia",
  UA: "Ukraine", PT: "Portugal", RO: "Romania", HU: "Hungary",
  GR: "Greece", TR: "Turkey", AE: "United Arab Emirates", SA: "Saudi Arabia",
};

function buildLocation(job: JSearchJob): string {
  if (job.job_is_remote) return "Remote";
  const countryCode = job.job_country?.toUpperCase() ?? "";
  const countryName = COUNTRY_NAMES[countryCode] ?? job.job_country ?? "";
  const isUS = countryCode === "US" || countryCode === "USA";

  if (isUS || !countryCode) {
    const parts = [job.job_city, job.job_state].filter(Boolean).join(", ");
    return parts || "United States";
  }

  // International: "City, Country" or just "Country"
  const parts = [job.job_city, countryName].filter(Boolean).join(", ");
  return parts || countryName;
}

export async function scrapeJSearch(): Promise<{
  added: number;
  updated: number;
}> {
  // Collect all jobs across queries, deduplicate by job_id
  const seen = new Map<string, JSearchJob>();
  for (const query of QUERIES) {
    const results = await fetchJSearchJobs(query);
    for (const job of results) {
      if (!seen.has(job.job_id)) seen.set(job.job_id, job);
    }
  }

  // Load existing jsearch external IDs
  const existing = await db
    .select({ id: jobs.id, externalId: jobs.externalId })
    .from(jobs)
    .where(eq(jobs.source, "jsearch"));

  const existingMap = new Map(
    existing
      .filter((e): e is { id: string; externalId: string } => e.externalId !== null)
      .map((e) => [e.externalId, e.id])
  );

  let added = 0;
  let updated = 0;

  for (const job of seen.values()) {
    if (!job.job_apply_link || !job.employer_name) continue;

    const tags = inferTags(job.job_title, job.job_description);
    const categories = inferCategories(job.job_title);
    const location = buildLocation(job);
    const salaryMin =
      job.job_salary_period === "YEAR" && job.job_min_salary
        ? Math.round(job.job_min_salary)
        : null;
    const salaryMax =
      job.job_salary_period === "YEAR" && job.job_max_salary
        ? Math.round(job.job_max_salary)
        : null;
    const postedAt = job.job_posted_at_datetime_utc
      ? new Date(job.job_posted_at_datetime_utc)
      : new Date();

    if (existingMap.has(job.job_id)) {
      await db
        .update(jobs)
        .set({
          title: job.job_title,
          description: job.job_description,
          location,
          isRemote: job.job_is_remote,
          salaryMin,
          salaryMax,
          tags,
          categories,
          applyUrl: job.job_apply_link,
          isActive: true,
          postedAt,
        })
        .where(eq(jobs.id, existingMap.get(job.job_id)!));
      updated++;
    } else {
      // Auto-create or find the company — never leave companyId null
      const companyId = await upsertCompanyFromJob({
        name: job.employer_name,
        website: job.employer_website,
        logoUrl: job.employer_logo,
        headquarters: buildLocation(job) !== "Remote" ? buildLocation(job) : null,
      });

      await db.insert(jobs).values({
        slug: makeJobSlug(job.job_title, job.employer_name),
        title: job.job_title,
        companyId,
        description: job.job_description,
        location,
        isRemote: job.job_is_remote,
        salaryMin,
        salaryMax,
        currency: job.job_salary_currency ?? "USD",
        experienceLevel: inferExperienceLevel(job.job_title),
        employmentType: "full-time",
        categories,
        tags,
        source: "jsearch",
        sourceUrl: `https://jsearch.p.rapidapi.com/job-details?job_id=${job.job_id}`,
        externalId: job.job_id,
        applyUrl: job.job_apply_link,
        isActive: true,
        postedAt,
      });
      added++;
    }
  }

  return { added, updated };
}
