import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { jobs, companies } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? "https://robojobs.dev";

  const [allJobs, allCompanies] = await Promise.all([
    db
      .select({ slug: jobs.slug, postedAt: jobs.postedAt })
      .from(jobs)
      .where(eq(jobs.isActive, true)),
    db.select({ slug: companies.slug, createdAt: companies.createdAt }).from(companies),
  ]);

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: baseUrl, lastModified: new Date(), changeFrequency: "daily", priority: 1 },
    { url: `${baseUrl}/jobs`, lastModified: new Date(), changeFrequency: "hourly", priority: 0.9 },
    { url: `${baseUrl}/companies`, lastModified: new Date(), changeFrequency: "daily", priority: 0.8 },
    { url: `${baseUrl}/post-job`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/alerts`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.4 },
  ];

  const jobRoutes: MetadataRoute.Sitemap = allJobs.map((j) => ({
    url: `${baseUrl}/jobs/${j.slug}`,
    lastModified: j.postedAt ?? new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));

  const companyRoutes: MetadataRoute.Sitemap = allCompanies.map((c) => ({
    url: `${baseUrl}/companies/${c.slug}`,
    lastModified: c.createdAt ?? new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));

  return [...staticRoutes, ...jobRoutes, ...companyRoutes];
}
