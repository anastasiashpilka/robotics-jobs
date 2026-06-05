import { db } from "@/lib/db";
import { jobApplications, applicationEvents, jobs, companies } from "@/lib/db/schema";
import { eq, and, desc, asc } from "drizzle-orm";
import type { JobApplication, ApplicationEvent } from "@/lib/db/schema";

export const APPLICATION_STATUSES = ["applied", "interviewing", "offer", "rejected", "withdrawn"] as const;
export type ApplicationStatus = typeof APPLICATION_STATUSES[number];

export type ApplicationWithJob = {
  application: JobApplication;
  job: { id: string; slug: string; title: string; location: string | null; isRemote: boolean | null };
  company: { id: string; name: string; slug: string; logoUrl: string | null } | null;
};

export async function getUserApplications(userId: string): Promise<ApplicationWithJob[]> {
  return db
    .select({
      application: jobApplications,
      job: {
        id: jobs.id,
        slug: jobs.slug,
        title: jobs.title,
        location: jobs.location,
        isRemote: jobs.isRemote,
      },
      company: {
        id: companies.id,
        name: companies.name,
        slug: companies.slug,
        logoUrl: companies.logoUrl,
      },
    })
    .from(jobApplications)
    .innerJoin(jobs, eq(jobApplications.jobId, jobs.id))
    .leftJoin(companies, eq(jobs.companyId, companies.id))
    .where(eq(jobApplications.userId, userId))
    .orderBy(desc(jobApplications.appliedAt));
}

export async function getApplication(userId: string, jobId: string): Promise<JobApplication | null> {
  const row = await db.query.jobApplications.findFirst({
    where: and(eq(jobApplications.userId, userId), eq(jobApplications.jobId, jobId)),
  });
  return row ?? null;
}

export async function createApplication(
  userId: string,
  jobId: string,
  data?: { notes?: string; followUpDate?: Date }
): Promise<JobApplication> {
  const [row] = await db
    .insert(jobApplications)
    .values({ userId, jobId, status: "applied", ...data })
    .returning();
  await db.insert(applicationEvents).values({ applicationId: row.id, status: "applied" });
  return row;
}

export async function updateApplication(
  id: string,
  userId: string,
  data: { status?: ApplicationStatus; notes?: string; followUpDate?: Date | null; note?: string }
): Promise<JobApplication | null> {
  const { note, ...updateData } = data;
  const [row] = await db
    .update(jobApplications)
    .set({ ...updateData, updatedAt: new Date() })
    .where(and(eq(jobApplications.id, id), eq(jobApplications.userId, userId)))
    .returning();
  if (!row) return null;
  if (data.status) {
    await db.insert(applicationEvents).values({
      applicationId: id,
      status: data.status,
      note: note ?? null,
    });
  }
  return row;
}

export async function getApplicationEvents(applicationId: string): Promise<ApplicationEvent[]> {
  return db
    .select()
    .from(applicationEvents)
    .where(eq(applicationEvents.applicationId, applicationId))
    .orderBy(asc(applicationEvents.changedAt));
}

export async function deleteApplication(id: string, userId: string): Promise<boolean> {
  const result = await db
    .delete(jobApplications)
    .where(and(eq(jobApplications.id, id), eq(jobApplications.userId, userId)));
  return (result.rowCount ?? 0) > 0;
}
