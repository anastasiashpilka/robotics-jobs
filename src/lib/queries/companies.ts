import { cache } from "react";
import { db } from "@/lib/db";
import { companies, jobs } from "@/lib/db/schema";
import { eq, ilike, sql, desc, inArray, and } from "drizzle-orm";
import type { CompanyCategory } from "@/lib/types";
import slugify from "slugify";

export async function getCompanyJobCounts(
  companyIds: string[]
): Promise<Record<string, number>> {
  if (companyIds.length === 0) return {};
  const rows = await db
    .select({
      companyId: jobs.companyId,
      count: sql<number>`cast(count(*) as int)`,
    })
    .from(jobs)
    .where(and(eq(jobs.isActive, true), inArray(jobs.companyId, companyIds)))
    .groupBy(jobs.companyId);
  return Object.fromEntries(
    rows
      .filter((r) => r.companyId !== null)
      .map((r) => [r.companyId!, r.count])
  );
}

export async function getCompanyLatestJobDates(
  companyIds: string[]
): Promise<Record<string, Date>> {
  if (companyIds.length === 0) return {};
  const rows = await db
    .select({
      companyId: jobs.companyId,
      latest: sql<string>`max(${jobs.postedAt})`,
    })
    .from(jobs)
    .where(and(eq(jobs.isActive, true), inArray(jobs.companyId, companyIds)))
    .groupBy(jobs.companyId);
  return Object.fromEntries(
    rows
      .filter((r) => r.companyId !== null && r.latest !== null)
      .map((r) => [r.companyId!, new Date(r.latest)])
  );
}

export async function getCompanies(filters: {
  query?: string;
  categories?: CompanyCategory[];
} = {}) {
  const { query, categories = [] } = filters;
  const conditions = [];

  if (query) {
    conditions.push(ilike(companies.name, `%${query}%`));
  }

  if (categories.length > 0) {
    conditions.push(
      sql`${companies.categories} && ARRAY[${sql.join(
        categories.map((c) => sql`${c}`),
        sql`, `
      )}]::text[]`
    );
  }

  return db
    .select()
    .from(companies)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(companies.isFeatured), companies.name);
}

export async function getCompanyBySlug(slug: string) {
  return db.query.companies.findFirst({
    where: eq(companies.slug, slug),
  });
}

export async function getFeaturedCompanies(limit = 8) {
  return db
    .select()
    .from(companies)
    .where(eq(companies.isFeatured, true))
    .orderBy(companies.name)
    .limit(limit);
}

export async function getCompanyJobCount(companyId: string) {
  const result = await db
    .select({ count: sql<number>`cast(count(*) as int)` })
    .from(jobs)
    .where(and(eq(jobs.companyId, companyId), eq(jobs.isActive, true)));
  return result[0]?.count ?? 0;
}

export const getCompanyStats = cache(async function getCompanyStats() {
  const result = await db
    .select({ count: sql<number>`cast(count(*) as int)` })
    .from(companies);
  return result[0]?.count ?? 0;
});

export async function upsertCompanyByName(
  name: string,
  logoUrl?: string | null,
  website?: string | null
): Promise<string> {
  const existing = await db
    .select({ id: companies.id })
    .from(companies)
    .where(ilike(companies.name, name))
    .limit(1);

  if (existing.length > 0) return existing[0].id;

  const rand = Math.random().toString(36).slice(2, 6);
  const slug = `${slugify(name, { lower: true, strict: true })}-${rand}`;
  const [company] = await db
    .insert(companies)
    .values({ name, slug, logoUrl: logoUrl ?? null, website: website ?? null })
    .returning({ id: companies.id });

  if (!company) throw new Error("Company insert returned no rows");
  return company.id;
}
