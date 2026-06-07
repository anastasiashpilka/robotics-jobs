import { db } from "@/lib/db";
import { jobs, companies, users, jobAlerts, jobApplications, savedJobs } from "@/lib/db/schema";
import { eq, desc, and, sql } from "drizzle-orm";

export type AdminStats = {
  totalJobs: number;
  activeJobs: number;
  totalCompanies: number;
  totalUsers: number;
  totalAlerts: number;
  verifiedAlerts: number;
  pendingDirectJobs: number;
};

export async function getUserCount(): Promise<number> {
  const [{ v }] = await db
    .select({ v: sql<number>`cast(count(*) as int)` })
    .from(users);
  return v;
}

export async function getAdminStats(): Promise<AdminStats> {
  const count = () => sql<number>`cast(count(*) as int)`;

  const [
    [{ v: totalJobs }],
    [{ v: activeJobs }],
    [{ v: totalCompanies }],
    [{ v: totalUsers }],
    [{ v: totalAlerts }],
    [{ v: verifiedAlerts }],
    [{ v: pendingDirectJobs }],
  ] = await Promise.all([
    db.select({ v: count() }).from(jobs),
    db.select({ v: count() }).from(jobs).where(eq(jobs.isActive, true)),
    db.select({ v: count() }).from(companies),
    db.select({ v: count() }).from(users),
    db.select({ v: count() }).from(jobAlerts),
    db.select({ v: count() }).from(jobAlerts).where(eq(jobAlerts.isVerified, true)),
    db.select({ v: count() }).from(jobs).where(eq(jobs.reviewStatus, "pending")),
  ]);

  return {
    totalJobs,
    activeJobs,
    totalCompanies,
    totalUsers,
    totalAlerts,
    verifiedAlerts,
    pendingDirectJobs,
  };
}

export type AdminJob = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  companyName: string | null;
  companySlug: string | null;
  source: string | null;
  isActive: boolean | null;
  isFeatured: boolean | null;
  postedAt: Date | null;
  viewsCount: number | null;
  location: string | null;
  isRemote: boolean | null;
  experienceLevel: string | null;
  employmentType: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  currency: string | null;
  categories: string[] | null;
  tags: string[] | null;
  applyUrl: string;
  reviewStatus: string | null;
  reviewNote: string | null;
};

export async function getAdminJobs(limit = 300): Promise<AdminJob[]> {
  return db
    .select({
      id: jobs.id,
      slug: jobs.slug,
      title: jobs.title,
      description: jobs.description,
      companyName: companies.name,
      companySlug: companies.slug,
      source: jobs.source,
      isActive: jobs.isActive,
      isFeatured: jobs.isFeatured,
      postedAt: jobs.postedAt,
      viewsCount: jobs.viewsCount,
      location: jobs.location,
      isRemote: jobs.isRemote,
      experienceLevel: jobs.experienceLevel,
      employmentType: jobs.employmentType,
      salaryMin: jobs.salaryMin,
      salaryMax: jobs.salaryMax,
      currency: jobs.currency,
      categories: jobs.categories,
      tags: jobs.tags,
      applyUrl: jobs.applyUrl,
      reviewStatus: jobs.reviewStatus,
      reviewNote: jobs.reviewNote,
    })
    .from(jobs)
    .leftJoin(companies, eq(jobs.companyId, companies.id))
    .orderBy(desc(jobs.postedAt))
    .limit(limit);
}

export type AdminAlert = {
  id: string;
  email: string;
  frequency: string | null;
  isVerified: boolean | null;
  filters: string;
  lastSentAt: Date | null;
  createdAt: Date | null;
};

export async function getAdminAlerts(): Promise<AdminAlert[]> {
  return db.select().from(jobAlerts).orderBy(desc(jobAlerts.createdAt));
}

export async function getJobPosterEmail(jobId: string): Promise<{
  title: string;
  slug: string;
  companyName: string | null;
  posterEmail: string | null;
} | null> {
  const [row] = await db
    .select({
      title: jobs.title,
      slug: jobs.slug,
      companyName: companies.name,
      posterEmail: users.email,
    })
    .from(jobs)
    .leftJoin(companies, eq(jobs.companyId, companies.id))
    .leftJoin(users, eq(jobs.postedByUserId, users.id))
    .where(eq(jobs.id, jobId))
    .limit(1);

  return row ?? null;
}

export type AdminUser = {
  id: string;
  email: string | null;
  name: string | null;
  role: string;
  createdAt: Date | null;
  applicationCount: number;
  savedCount: number;
};

export async function getAdminUsers(): Promise<AdminUser[]> {
  return db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      role: users.role,
      createdAt: users.createdAt,
      applicationCount: sql<number>`cast(count(distinct ${jobApplications.jobId}) as int)`,
      savedCount: sql<number>`cast(count(distinct ${savedJobs.jobId}) as int)`,
    })
    .from(users)
    .leftJoin(jobApplications, eq(jobApplications.userId, users.id))
    .leftJoin(savedJobs, eq(savedJobs.userId, users.id))
    .groupBy(users.id)
    .orderBy(desc(users.createdAt));
}

export type AdminCompany = {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  website: string | null;
  description: string | null;
  headquarters: string | null;
  sizeRange: string | null;
  isFeatured: boolean | null;
  activeJobCount: number;
};

export async function getAdminCompanies(): Promise<AdminCompany[]> {
  return db
    .select({
      id: companies.id,
      name: companies.name,
      slug: companies.slug,
      logoUrl: companies.logoUrl,
      website: companies.website,
      description: companies.description,
      headquarters: companies.headquarters,
      sizeRange: companies.sizeRange,
      isFeatured: companies.isFeatured,
      activeJobCount: sql<number>`cast(count(distinct ${jobs.id}) as int)`,
    })
    .from(companies)
    .leftJoin(jobs, and(eq(jobs.companyId, companies.id), eq(jobs.isActive, true)))
    .groupBy(companies.id)
    .orderBy(companies.name);
}
