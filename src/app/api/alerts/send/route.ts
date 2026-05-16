import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { jobAlerts, jobs, companies } from "@/lib/db/schema";
import { eq, and, gt, sql, desc } from "drizzle-orm";
import { render } from "@react-email/render";
import DigestEmail, { type DigestJob } from "@/lib/email/DigestEmail";
import { getResend, FROM_ADDRESS } from "@/lib/email/resend";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const secret = req.headers.get("x-cron-secret");
  if (secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const todayIsMonday = new Date().getDay() === 1;
  const allAlerts = await db.query.jobAlerts.findMany({
    where: eq(jobAlerts.isVerified, true),
  });

  let sent = 0;
  let skipped = 0;

  for (const alert of allAlerts) {
    if (alert.frequency === "weekly" && !todayIsMonday) {
      skipped++;
      continue;
    }

    const since = alert.lastSentAt ?? new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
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
      .select({
        job: jobs,
        company: { name: companies.name },
      })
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

    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? "https://robojobs.dev";
    const unsubscribeUrl = `${baseUrl}/alerts`;

    const html = await render(
      DigestEmail({
        jobs: digestJobs,
        frequency: alert.frequency ?? "weekly",
        unsubscribeUrl,
      }) as React.ReactElement
    );

    await getResend().emails.send({
      from: FROM_ADDRESS,
      to: alert.email,
      subject: `${rows.length} new robotics ${rows.length === 1 ? "job" : "jobs"} for you`,
      html,
    });

    await db
      .update(jobAlerts)
      .set({ lastSentAt: new Date() })
      .where(eq(jobAlerts.id, alert.id));

    sent++;
  }

  return NextResponse.json({ sent, skipped });
}

function parseFilters(raw: string): Record<string, unknown> & {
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
