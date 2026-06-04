import { db } from "@/lib/db";
import { companies, jobs } from "@/lib/db/schema";
import { eq, and, isNotNull } from "drizzle-orm";
import {
  isRoboticsJob,
  makeJobSlug,
  inferExperienceLevel,
  inferTags,
  inferCategories,
} from "./shared";

interface AshbyPosting {
  id: string;
  title: string;
  team: string | null;
  isRemote: boolean;
  location: string | null;
  department: string | null;
  employmentType: string | null; // "FullTime" | "PartTime" | "Contract" | "Intern"
  descriptionHtml: string | null;
  publishedDate: string | null;
  externalLink: string;
}

interface AshbyResponse {
  success: boolean;
  results: {
    jobPostings: AshbyPosting[];
  };
}

function mapEmploymentType(ashbyType: string | null): string {
  switch (ashbyType) {
    case "PartTime": return "part-time";
    case "Contract": return "contract";
    case "Intern": return "internship";
    default: return "full-time";
  }
}

export async function scrapeAshby(): Promise<{
  added: number;
  updated: number;
  deactivated: number;
}> {
  const allCompanies = await db
    .select({
      id: companies.id,
      name: companies.name,
      ashbySlug: companies.ashbySlug,
    })
    .from(companies)
    .where(isNotNull(companies.ashbySlug));

  let added = 0;
  let updated = 0;
  let deactivated = 0;

  for (const company of allCompanies) {
    const boardSlug = company.ashbySlug!;
    let data: AshbyResponse;

    try {
      const res = await fetch(
        `https://api.ashbyhq.com/posting-api/job-board/${boardSlug}`,
        { next: { revalidate: 0 } }
      );
      if (!res.ok) {
        console.warn(`Ashby: ${boardSlug} returned ${res.status}`);
        continue;
      }
      data = await res.json();
    } catch (err) {
      console.warn(`Ashby: failed to fetch ${boardSlug}:`, err);
      continue;
    }

    if (!data.success || !data.results?.jobPostings) continue;

    const roboticsJobs = data.results.jobPostings.filter((j) =>
      isRoboticsJob(j.title)
    );

    const existing = await db
      .select({ id: jobs.id, externalId: jobs.externalId })
      .from(jobs)
      .where(and(eq(jobs.companyId, company.id), eq(jobs.source, "ashby")));

    const existingMap = new Map(
      existing
        .filter((e): e is { id: string; externalId: string } => e.externalId !== null)
        .map((e) => [e.externalId, e.id])
    );
    const seenExternalIds = new Set<string>();

    for (const post of roboticsJobs) {
      const externalId = post.id;
      seenExternalIds.add(externalId);

      const description = post.descriptionHtml ?? "";
      const location = post.location ?? "";
      const tags = inferTags(post.title, description);
      const categories = inferCategories(post.title);
      // Ashby-hosted job pages embed the form at /application; external links are left as-is
      const applyUrl = post.externalLink.includes("jobs.ashbyhq.com")
        ? `${post.externalLink}/application`
        : post.externalLink;

      if (existingMap.has(externalId)) {
        await db
          .update(jobs)
          .set({
            title: post.title,
            description,
            location,
            isRemote: post.isRemote,
            tags,
            categories,
            applyUrl,
            isActive: true,
            postedAt: post.publishedDate ? new Date(post.publishedDate) : new Date(),
          })
          .where(eq(jobs.id, existingMap.get(externalId)!));
        updated++;
      } else {
        await db.insert(jobs).values({
          slug: makeJobSlug(post.title, company.name),
          title: post.title,
          companyId: company.id,
          description,
          location,
          isRemote: post.isRemote,
          experienceLevel: inferExperienceLevel(post.title),
          employmentType: mapEmploymentType(post.employmentType),
          categories,
          tags,
          source: "ashby",
          sourceUrl: `https://api.ashbyhq.com/posting-api/job-board/${boardSlug}/posting/${post.id}`,
          externalId,
          applyUrl,
          isActive: true,
          postedAt: post.publishedDate ? new Date(post.publishedDate) : new Date(),
        });
        added++;
      }
    }

    for (const [externalId, jobId] of existingMap) {
      if (!seenExternalIds.has(externalId)) {
        await db.update(jobs).set({ isActive: false }).where(eq(jobs.id, jobId));
        deactivated++;
      }
    }
  }

  return { added, updated, deactivated };
}
