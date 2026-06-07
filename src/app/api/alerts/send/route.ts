import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { jobAlerts, jobs, companies } from "@/lib/db/schema";
import { eq, and, gt, sql, desc } from "drizzle-orm";
import { render } from "@react-email/render";
import DigestEmail, { type DigestJob } from "@/lib/email/DigestEmail";
import { sendEmail } from "@/lib/email/resend";

export const dynamic = "force-dynamic";

// Cron schedule (vercel.json):
//   Daily  digest → 0 8 * * *   (08:00 UTC every day)       ?type=daily
//   Weekly digest → 0 8 * * 1   (08:00 UTC every Monday)    ?type=weekly
//   Admin manual  → no type param → sends both

export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");
  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const type = req.nextUrl.searchParams.get("type") as "daily" | "weekly" | null;

  const allAlerts = await db.query.jobAlerts.findMany({
    where: eq(jobAlerts.isVerified, true),
  });

  // Filter by frequency when called from a specific cron; send all when manual
  const targets = type
    ? allAlerts.filter((a) => a.frequency === type)
    : allAlerts;

  let sent = 0;
  let skipped = 0;

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? "https://roboticvacancie.vercel.app";

  for (const alert of targets) {
    const lookbackMs =
      alert.frequency === "daily"
        ? 24 * 60 * 60 * 1000
        : 7 * 24 * 60 * 60 * 1000;

    const since = alert.lastSentAt ?? new Date(Date.now() - lookbackMs);
    const filters = parseFilters(alert.filters);

    const conditions = [
      eq(jobs.isActive, true),
      gt(jobs.postedAt, since),
    ];

    if (filters.remote) conditions.push(eq(jobs.isRemote, true));
    if (filters.experienceLevel?.length) {
      conditions.push(
        sql`${jobs.experienceLevel} = ANY(ARRAY[${sql.join(
          filters.experienceLevel.map((l: string) => sql`${l}`),
          sql`, `
        )}]::text[])`
      );
    }
    if (filters.tags?.length) {
      conditions.push(
        sql`${jobs.tags} && ARRAY[${sql.join(
          filters.tags.map((t: string) => sql`${t}`),
          sql`, `
        )}]::text[]`
      );
    }
    if (filters.query) {
      conditions.push(
        sql`(${jobs.title} ilike ${"%" + filters.query + "%"} OR ${jobs.description} ilike ${"%" + filters.query + "%"})`
      );
    }

    const rows = await db
      .select({ job: jobs, company: { name: companies.name } })
      .from(jobs)
      .leftJoin(companies, eq(jobs.companyId, companies.id))
      .where(and(...conditions))
      .orderBy(desc(jobs.postedAt))
      .limit(20);

    if (rows.length === 0) {
      skipped++;
      continue;
    }

    const digestJobs: DigestJob[] = rows.map(({ job, company }) => ({
      title: job.title,
      companyName: company?.name ?? "Unknown",
      location: job.location,
      isRemote: job.isRemote ?? false,
      experienceLevel: job.experienceLevel,
      applyUrl: job.applyUrl,
      slug: job.slug,
    }));

    const html = await render(
      DigestEmail({
        jobs: digestJobs,
        frequency: alert.frequency ?? "weekly",
        unsubscribeUrl: `${baseUrl}/alerts`,
        baseUrl,
      }) as React.ReactElement
    );

    try {
      await sendEmail({
        to: alert.email,
        subject: `${rows.length} new robotics ${rows.length === 1 ? "job" : "jobs"} for you`,
        html,
      });
    } catch (err) {
      console.error(`[alerts/send] Failed for ${alert.email}:`, err);
      skipped++;
      continue;
    }

    await db
      .update(jobAlerts)
      .set({ lastSentAt: new Date() })
      .where(eq(jobAlerts.id, alert.id));

    sent++;
  }

  return NextResponse.json({ sent, skipped, type: type ?? "all" });
}

function parseFilters(raw: string): {
  remote?: boolean;
  experienceLevel?: string[];
  tags?: string[];
  query?: string;
} {
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}
