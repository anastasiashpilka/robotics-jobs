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

interface GHJob {
  id: number;
  title: string;
  content: string;
  absolute_url: string;
  location: { name: string };
  updated_at: string;
}

interface GHResponse {
  jobs: GHJob[];
}

export async function scrapeGreenhouse(): Promise<{
  added: number;
  updated: number;
  deactivated: number;
}> {
  const allCompanies = await db
    .select({
      id: companies.id,
      name: companies.name,
      greenhouseSlug: companies.greenhouseSlug,
    })
    .from(companies)
    .where(isNotNull(companies.greenhouseSlug));

  let added = 0;
  let updated = 0;
  let deactivated = 0;

  for (const company of allCompanies) {
    const boardSlug = company.greenhouseSlug!;
    let data: GHResponse;

    try {
      const res = await fetch(
        `https://api.greenhouse.io/v1/boards/${boardSlug}/jobs?content=true`,
        { next: { revalidate: 0 } }
      );
      if (!res.ok) {
        console.warn(`Greenhouse: ${boardSlug} returned ${res.status}`);
        continue;
      }
      data = await res.json();
    } catch (err) {
      console.warn(`Greenhouse: failed to fetch ${boardSlug}:`, err);
      continue;
    }

    const roboticsJobs = (data.jobs ?? []).filter((j) =>
      isRoboticsJob(j.title)
    );

    // Load all existing greenhouse jobs for this company
    const existing = await db
      .select({ id: jobs.id, externalId: jobs.externalId })
      .from(jobs)
      .where(
        and(eq(jobs.companyId, company.id), eq(jobs.source, "greenhouse"))
      );

    const existingMap = new Map(
      existing
        .filter((e): e is { id: string; externalId: string } => e.externalId !== null)
        .map((e) => [e.externalId, e.id])
    );
    const seenExternalIds = new Set<string>();

    for (const ghJob of roboticsJobs) {
      const externalId = String(ghJob.id);
      seenExternalIds.add(externalId);

      const tags = inferTags(ghJob.title, ghJob.content);
      const categories = inferCategories(ghJob.title);
      const location = ghJob.location?.name ?? "";
      const isRemote =
        location.toLowerCase().includes("remote") ||
        location.toLowerCase().includes("anywhere");

      const applyUrl = `${ghJob.absolute_url}#app`;

      if (existingMap.has(externalId)) {
        await db
          .update(jobs)
          .set({
            title: ghJob.title,
            description: ghJob.content,
            location,
            isRemote,
            tags,
            categories,
            applyUrl,
            isActive: true,
            postedAt: new Date(ghJob.updated_at),
          })
          .where(eq(jobs.id, existingMap.get(externalId)!));
        updated++;
      } else {
        await db.insert(jobs).values({
          slug: makeJobSlug(ghJob.title, company.name),
          title: ghJob.title,
          companyId: company.id,
          description: ghJob.content,
          location,
          isRemote,
          experienceLevel: inferExperienceLevel(ghJob.title),
          employmentType: "full-time",
          categories,
          tags,
          source: "greenhouse",
          sourceUrl: `https://api.greenhouse.io/v1/boards/${boardSlug}/jobs/${ghJob.id}`,
          externalId,
          applyUrl,
          isActive: true,
          postedAt: new Date(ghJob.updated_at),
        });
        added++;
      }
    }

    // Deactivate jobs no longer on the board
    for (const [externalId, jobId] of existingMap) {
      if (!seenExternalIds.has(externalId)) {
        await db
          .update(jobs)
          .set({ isActive: false })
          .where(eq(jobs.id, jobId));
        deactivated++;
      }
    }
  }

  return { added, updated, deactivated };
}
