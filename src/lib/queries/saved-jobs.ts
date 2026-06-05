import { db } from "@/lib/db";
import { savedJobs, jobs, companies } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";
import type { JobWithCompany } from "@/lib/queries/jobs";

export async function getSavedJobIds(userId: string): Promise<string[]> {
  const rows = await db
    .select({ jobId: savedJobs.jobId })
    .from(savedJobs)
    .where(eq(savedJobs.userId, userId));
  return rows.map((r) => r.jobId);
}

export async function getSavedJobs(userId: string): Promise<JobWithCompany[]> {
  return db
    .select({
      job: jobs,
      company: {
        id: companies.id,
        name: companies.name,
        slug: companies.slug,
        logoUrl: companies.logoUrl,
        website: companies.website,
        headquarters: companies.headquarters,
      },
    })
    .from(savedJobs)
    .innerJoin(jobs, eq(savedJobs.jobId, jobs.id))
    .leftJoin(companies, eq(jobs.companyId, companies.id))
    .where(eq(savedJobs.userId, userId))
    .orderBy(desc(savedJobs.savedAt));
}

export async function getSavedJobTags(userId: string): Promise<string[]> {
  const rows = await db
    .select({ tags: jobs.tags })
    .from(savedJobs)
    .innerJoin(jobs, eq(savedJobs.jobId, jobs.id))
    .where(eq(savedJobs.userId, userId));
  const allTags = rows.flatMap((r) => r.tags ?? []);
  return [...new Set(allTags)];
}
