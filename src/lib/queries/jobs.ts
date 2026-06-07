import { cache } from "react";
import { db } from "@/lib/db";
import { jobs, companies, jobAlerts, savedJobs, userProfiles } from "@/lib/db/schema";
import { eq, and, ilike, or, gte, sql, desc, inArray, notInArray } from "drizzle-orm";
import type { JobFilters, ExperienceLevel, EmploymentType, JobCategory } from "@/lib/types";
import slugify from "slugify";

export const PAGE_SIZE = 20;

export type JobWithCompany = {
  job: typeof jobs.$inferSelect;
  company: {
    id: string;
    name: string;
    slug: string;
    logoUrl: string | null;
    website: string | null;
    headquarters: string | null;
  } | null;
};

export function parseJobFilters(
  params: Record<string, string | string[] | undefined>
): JobFilters {
  const toArray = (v: string | string[] | undefined): string[] => {
    if (!v) return [];
    return Array.isArray(v) ? v : [v];
  };
  return {
    query: params.query as string | undefined,
    location: params.location as string | undefined,
    remote: params.remote === "true" ? true : undefined,
    experienceLevel: toArray(params.experience) as ExperienceLevel[],
    employmentType: toArray(params.type) as EmploymentType[],
    categories: toArray(params.category) as JobCategory[],
    tags: toArray(params.tags),
    salaryMin: params.salaryMin ? parseInt(params.salaryMin as string, 10) : undefined,
    companySlug: params.company as string | undefined,
    page: params.page ? parseInt(params.page as string, 10) : 1,
  };
}

export async function getJobs(filters: JobFilters = {}, sort: string = "recent") {
  const {
    query,
    location,
    remote,
    experienceLevel = [],
    employmentType = [],
    categories = [],
    tags = [],
    salaryMin,
    companySlug,
    page = 1,
  } = filters;

  const conditions = [eq(jobs.isActive, true)];

  if (query) {
    conditions.push(
      or(
        ilike(jobs.title, `%${query}%`),
        ilike(jobs.description, `%${query}%`)
      )!
    );
  }

  if (location) {
    conditions.push(ilike(jobs.location, `%${location}%`));
  }

  if (remote === true) {
    conditions.push(eq(jobs.isRemote, true));
  }

  if (experienceLevel.length > 0) {
    conditions.push(inArray(jobs.experienceLevel, experienceLevel));
  }

  if (employmentType.length > 0) {
    conditions.push(inArray(jobs.employmentType, employmentType));
  }

  if (categories.length > 0) {
    conditions.push(
      sql`${jobs.categories} && ARRAY[${sql.join(
        categories.map((c) => sql`${c}`),
        sql`, `
      )}]::text[]`
    );
  }

  if (tags.length > 0) {
    conditions.push(
      sql`${jobs.tags} && ARRAY[${sql.join(
        tags.map((t) => sql`${t}`),
        sql`, `
      )}]::text[]`
    );
  }

  if (salaryMin) {
    conditions.push(gte(jobs.salaryMin, salaryMin));
  }

  if (companySlug) {
    const company = await db.query.companies.findFirst({
      where: eq(companies.slug, companySlug),
      columns: { id: true },
    });
    // Use a never-matching UUID if company not found so the filter returns 0 results
    conditions.push(eq(jobs.companyId, company?.id ?? "00000000-0000-0000-0000-000000000000"));
  }

  const where = and(...conditions);
  const offset = (page - 1) * PAGE_SIZE;

  const orderClauses =
    sort === "salary"
      ? [desc(jobs.salaryMax), desc(jobs.postedAt)]
      : sort === "relevant"
      ? [desc(jobs.isFeatured), desc(jobs.postedAt)]
      : [desc(jobs.postedAt)];

  const [rows, countResult] = await Promise.all([
    db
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
      .from(jobs)
      .leftJoin(companies, eq(jobs.companyId, companies.id))
      .where(where)
      .orderBy(...orderClauses)
      .limit(PAGE_SIZE)
      .offset(offset),

    db
      .select({ count: sql<number>`cast(count(*) as int)` })
      .from(jobs)
      .where(where),
  ]);

  const count = countResult[0]?.count ?? 0;
  return {
    jobs: rows,
    count,
    totalPages: Math.ceil(count / PAGE_SIZE),
    page,
    pageSize: PAGE_SIZE,
  };
}

export async function getJobBySlug(slug: string) {
  const row = await db
    .select({ job: jobs, company: companies })
    .from(jobs)
    .leftJoin(companies, eq(jobs.companyId, companies.id))
    .where(and(eq(jobs.slug, slug), eq(jobs.isActive, true)))
    .limit(1);

  return row[0] ?? null;
}

export async function getFeaturedJobs(limit = 6) {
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
    .from(jobs)
    .leftJoin(companies, eq(jobs.companyId, companies.id))
    .where(and(eq(jobs.isActive, true), eq(jobs.isFeatured, true)))
    .orderBy(desc(jobs.postedAt))
    .limit(limit);
}

export async function getSimilarJobs(jobId: string, tags: string[], limit = 3) {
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
    .from(jobs)
    .leftJoin(companies, eq(jobs.companyId, companies.id))
    .where(
      and(
        eq(jobs.isActive, true),
        sql`${jobs.id} != ${jobId}`,
        sql`${jobs.tags} && ARRAY[${sql.join(
          tags.map((t) => sql`${t}`),
          sql`, `
        )}]::text[]`
      )
    )
    .orderBy(desc(jobs.postedAt))
    .limit(limit);
}

export const getJobStats = cache(async function getJobStats() {
  const [total, remoteCount, recentCount] = await Promise.all([
    db
      .select({ count: sql<number>`cast(count(*) as int)` })
      .from(jobs)
      .where(eq(jobs.isActive, true)),
    db
      .select({ count: sql<number>`cast(count(*) as int)` })
      .from(jobs)
      .where(and(eq(jobs.isActive, true), eq(jobs.isRemote, true))),
    db
      .select({ count: sql<number>`cast(count(*) as int)` })
      .from(jobs)
      .where(
        and(
          eq(jobs.isActive, true),
          gte(jobs.postedAt, sql`now() - interval '7 days'`)
        )
      ),
  ]);

  return {
    total: total[0]?.count ?? 0,
    remote: remoteCount[0]?.count ?? 0,
    recentlyAdded: recentCount[0]?.count ?? 0,
  };
});

export async function getJobsByCompany(companyId: string) {
  return db
    .select({ job: jobs })
    .from(jobs)
    .where(and(eq(jobs.companyId, companyId), eq(jobs.isActive, true)))
    .orderBy(desc(jobs.postedAt));
}

export async function incrementJobViews(jobId: string) {
  await db
    .update(jobs)
    .set({ viewsCount: sql`${jobs.viewsCount} + 1` })
    .where(eq(jobs.id, jobId));
}

export async function getJobsByEmployer(userId: string): Promise<JobWithCompany[]> {
  const rows = await db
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
    .from(jobs)
    .leftJoin(companies, eq(jobs.companyId, companies.id))
    .where(eq(jobs.postedByUserId, userId))
    .orderBy(desc(jobs.postedAt));

  return rows;
}

export async function createDirectJob(data: {
  companyId: string;
  title: string;
  location: string;
  isRemote: boolean;
  description: string;
  salaryMin?: number | null;
  salaryMax?: number | null;
  experienceLevel?: ExperienceLevel | null;
  employmentType?: EmploymentType | null;
  categories?: string[];
  tags?: string[];
  applyUrl: string;
  postedByUserId?: string | null;
}): Promise<typeof jobs.$inferSelect> {
  const rand = Math.random().toString(36).slice(2, 6);
  const slug = `${slugify(data.title, { lower: true, strict: true })}-${rand}`;

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 30);

  const [job] = await db
    .insert(jobs)
    .values({
      slug,
      title: data.title,
      companyId: data.companyId,
      description: data.description,
      location: data.location,
      isRemote: data.isRemote,
      salaryMin: data.salaryMin ?? null,
      salaryMax: data.salaryMax ?? null,
      experienceLevel: data.experienceLevel ?? null,
      employmentType: data.employmentType ?? null,
      categories: data.categories ?? [],
      tags: data.tags ?? [],
      applyUrl: data.applyUrl,
      postedByUserId: data.postedByUserId ?? null,
      source: "direct",
      isActive: false,
      reviewStatus: "pending",
      expiresAt,
    })
    .returning();

  if (!job) throw new Error("Job insert returned no rows");
  return job;
}

export async function getRecommendedJobs(
  userId: string,
  limit = 6
): Promise<(JobWithCompany & { matchedSkills: string[] })[]> {
  const [profileRow, savedRows] = await Promise.all([
    db.query.userProfiles.findFirst({ where: eq(userProfiles.userId, userId) }),
    db
      .select({ jobId: savedJobs.jobId, tags: jobs.tags })
      .from(savedJobs)
      .innerJoin(jobs, eq(savedJobs.jobId, jobs.id))
      .where(eq(savedJobs.userId, userId)),
  ]);

  const skills = profileRow?.skills ?? [];
  const savedJobIds = savedRows.map((r) => r.jobId);
  const savedTags = [...new Set(savedRows.flatMap((r) => r.tags ?? []))];

  const whereConditions = [eq(jobs.isActive, true)];
  if (savedJobIds.length > 0) {
    whereConditions.push(notInArray(jobs.id, savedJobIds));
  }

  const skillsArray =
    skills.length > 0
      ? sql`ARRAY[${sql.join(skills.map((s) => sql`${s}`), sql`, `)}]::text[]`
      : sql`ARRAY[]::text[]`;
  const savedTagsArray =
    savedTags.length > 0
      ? sql`ARRAY[${sql.join(savedTags.map((t) => sql`${t}`), sql`, `)}]::text[]`
      : sql`ARRAY[]::text[]`;

  const scoreExpr = sql<number>`
    (SELECT COUNT(*) FROM unnest(${jobs.tags}) AS t WHERE t = ANY(${skillsArray})) * 3
    + (SELECT COUNT(*) FROM unnest(${jobs.tags}) AS t WHERE t = ANY(${savedTagsArray})) * 2
    + LN(${jobs.viewsCount} + 1) * 0.5
    + CASE WHEN ${jobs.isFeatured} THEN 5 ELSE 0 END
  `;

  const rows = await db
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
      score: scoreExpr,
    })
    .from(jobs)
    .leftJoin(companies, eq(jobs.companyId, companies.id))
    .where(and(...whereConditions))
    .orderBy(desc(scoreExpr))
    .limit(limit);

  return rows.map((r) => ({
    job: r.job,
    company: r.company,
    matchedSkills: skills.filter((s) => (r.job.tags ?? []).includes(s)),
  }));
}

export async function getAlertSubscriberCount(): Promise<number> {
  const result = await db
    .select({ count: sql<number>`cast(count(*) as int)` })
    .from(jobAlerts)
    .where(eq(jobAlerts.isVerified, true));
  return result[0]?.count ?? 0;
}

export async function getSalaryBenchmark(
  tags: string[],
  experienceLevel?: string | null
): Promise<{ median: number | null; min: number | null; max: number | null; count: number }> {
  if (tags.length === 0) return { median: null, min: null, max: null, count: 0 };

  const conditions = [
    eq(jobs.isActive, true),
    sql`${jobs.salaryMax} IS NOT NULL`,
    sql`${jobs.tags} && ARRAY[${sql.join(tags.map((t) => sql`${t}`), sql`, `)}]::text[]`,
  ];
  if (experienceLevel) {
    conditions.push(eq(jobs.experienceLevel, experienceLevel as never));
  }

  const rows = await db
    .select({ salaryMin: jobs.salaryMin, salaryMax: jobs.salaryMax })
    .from(jobs)
    .where(and(...conditions))
    .limit(50);

  if (rows.length === 0) return { median: null, min: null, max: null, count: 0 };

  const mids = rows
    .map((r) => {
      if (r.salaryMin && r.salaryMax) return Math.round((r.salaryMin + r.salaryMax) / 2);
      return r.salaryMax ?? r.salaryMin ?? 0;
    })
    .filter(Boolean)
    .sort((a, b) => a - b);

  const mid = Math.floor(mids.length / 2);
  const median = mids.length % 2 === 0
    ? Math.round((mids[mid - 1] + mids[mid]) / 2)
    : mids[mid];

  return {
    median,
    min: mids[0] ?? null,
    max: mids[mids.length - 1] ?? null,
    count: mids.length,
  };
}

export async function getHomepageCategoryCounts() {
  const active = eq(jobs.isActive, true);

  const [software, hardware, vision, ml, research, embedded, operations, internships] =
    await Promise.all([
      db
        .select({ count: sql<number>`cast(count(*) as int)` })
        .from(jobs)
        .where(and(active, sql`${jobs.categories} && ARRAY[${"software"}]::text[]`)),
      db
        .select({ count: sql<number>`cast(count(*) as int)` })
        .from(jobs)
        .where(and(active, sql`${jobs.categories} && ARRAY[${"hardware"}]::text[]`)),
      db
        .select({ count: sql<number>`cast(count(*) as int)` })
        .from(jobs)
        .where(and(active, sql`${jobs.tags} && ARRAY[${"Computer Vision"}]::text[]`)),
      db
        .select({ count: sql<number>`cast(count(*) as int)` })
        .from(jobs)
        .where(and(active, sql`${jobs.tags} && ARRAY[${"Machine Learning"}]::text[]`)),
      db
        .select({ count: sql<number>`cast(count(*) as int)` })
        .from(jobs)
        .where(and(active, sql`${jobs.categories} && ARRAY[${"research"}]::text[]`)),
      db
        .select({ count: sql<number>`cast(count(*) as int)` })
        .from(jobs)
        .where(and(active, sql`${jobs.tags} && ARRAY[${"Embedded Systems"}]::text[]`)),
      db
        .select({ count: sql<number>`cast(count(*) as int)` })
        .from(jobs)
        .where(and(active, sql`${jobs.categories} && ARRAY[${"operations"}]::text[]`)),
      db
        .select({ count: sql<number>`cast(count(*) as int)` })
        .from(jobs)
        .where(and(active, eq(jobs.employmentType, "internship"))),
    ]);

  return {
    software: software[0]?.count ?? 0,
    hardware: hardware[0]?.count ?? 0,
    vision: vision[0]?.count ?? 0,
    ml: ml[0]?.count ?? 0,
    research: research[0]?.count ?? 0,
    embedded: embedded[0]?.count ?? 0,
    operations: operations[0]?.count ?? 0,
    internships: internships[0]?.count ?? 0,
  };
}
