import { db } from "@/lib/db";
import { companies, jobs } from "@/lib/db/schema";
import { eq, and, isNotNull } from "drizzle-orm";
import {
  isRoboticsJob,
  makeJobSlug,
  inferExperienceLevel,
  inferEmploymentType,
  inferTags,
  inferCategories,
} from "./shared";

interface LeverJob {
  id: string;
  text: string;
  categories: {
    commitment?: string;
    department?: string;
    location?: string;
    team?: string;
  };
  content: {
    descriptionHtml?: string;
    description?: string;
  };
  hostedUrl: string;
  applyUrl?: string;
  createdAt: number; // epoch ms
}

export async function scrapeLever(): Promise<{
  added: number;
  updated: number;
  deactivated: number;
}> {
  const allCompanies = await db
    .select({
      id: companies.id,
      name: companies.name,
      leverSlug: companies.leverSlug,
    })
    .from(companies)
    .where(isNotNull(companies.leverSlug));

  let added = 0;
  let updated = 0;
  let deactivated = 0;

  for (const company of allCompanies) {
    const boardSlug = company.leverSlug!;
    let postings: LeverJob[];

    try {
      const res = await fetch(
        `https://api.lever.co/v0/postings/${boardSlug}?mode=json`,
        { next: { revalidate: 0 } }
      );
      if (!res.ok) {
        console.warn(`Lever: ${boardSlug} returned ${res.status}`);
        continue;
      }
      postings = await res.json();
    } catch (err) {
      console.warn(`Lever: failed to fetch ${boardSlug}:`, err);
      continue;
    }

    const roboticsJobs = (postings ?? []).filter((j) =>
      isRoboticsJob(j.text)
    );

    const existing = await db
      .select({ id: jobs.id, externalId: jobs.externalId })
      .from(jobs)
      .where(and(eq(jobs.companyId, company.id), eq(jobs.source, "lever")));

    const existingMap = new Map(
      existing
        .filter((e): e is { id: string; externalId: string } => e.externalId !== null)
        .map((e) => [e.externalId, e.id])
    );
    const seenExternalIds = new Set<string>();

    for (const post of roboticsJobs) {
      const externalId = post.id;
      seenExternalIds.add(externalId);

      const description =
        post.content.descriptionHtml ?? post.content.description ?? "";
      const location = post.categories.location ?? "";
      const isRemote =
        location.toLowerCase().includes("remote") ||
        location.toLowerCase().includes("anywhere");
      const tags = inferTags(post.text, description);
      const categories = inferCategories(post.text);
      const applyUrl = post.applyUrl ?? post.hostedUrl;

      if (existingMap.has(externalId)) {
        await db
          .update(jobs)
          .set({
            title: post.text,
            description,
            location,
            isRemote,
            tags,
            categories,
            applyUrl,
            isActive: true,
            postedAt: new Date(post.createdAt),
          })
          .where(eq(jobs.id, existingMap.get(externalId)!));
        updated++;
      } else {
        await db.insert(jobs).values({
          slug: makeJobSlug(post.text, company.name),
          title: post.text,
          companyId: company.id,
          description,
          location,
          isRemote,
          experienceLevel: inferExperienceLevel(post.text),
          employmentType: inferEmploymentType(post.categories.commitment),
          categories,
          tags,
          source: "lever",
          sourceUrl: `https://api.lever.co/v0/postings/${boardSlug}/${post.id}`,
          externalId,
          applyUrl,
          isActive: true,
          postedAt: new Date(post.createdAt),
        });
        added++;
      }
    }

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
