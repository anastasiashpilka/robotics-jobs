"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { render } from "@react-email/render";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { jobs, jobAlerts, companies, users } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { sendEmail } from "@/lib/email/resend";
import { getJobPosterEmail } from "@/lib/queries/admin";
import JobApprovalEmail from "@/lib/email/JobApprovalEmail";
import JobRejectionEmail from "@/lib/email/JobRejectionEmail";
import DigestEmail, { type DigestJob } from "@/lib/email/DigestEmail";

const ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? "anastasia.shpilka06@gmail.com";

async function assertAdmin() {
  const session = await auth();
  if (session?.user?.email !== ADMIN_EMAIL) redirect("/");
}

export async function adminToggleJobActive(jobId: string, isActive: boolean) {
  await assertAdmin();
  await db.update(jobs).set({ isActive }).where(eq(jobs.id, jobId));
  revalidatePath("/admin");
}

export async function adminToggleJobFeatured(jobId: string, isFeatured: boolean) {
  await assertAdmin();
  await db.update(jobs).set({ isFeatured }).where(eq(jobs.id, jobId));
  revalidatePath("/admin");
}

export async function adminDeleteJob(jobId: string) {
  await assertAdmin();
  await db.delete(jobs).where(eq(jobs.id, jobId));
  revalidatePath("/admin");
}

export async function adminApproveJob(jobId: string): Promise<void> {
  await assertAdmin();

  const info = await getJobPosterEmail(jobId);

  await db
    .update(jobs)
    .set({ isActive: true, reviewStatus: "approved", reviewNote: null })
    .where(eq(jobs.id, jobId));

  if (info?.posterEmail) {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000";
    const jobUrl = `${baseUrl}/jobs/${info.slug}`;
    try {
      const html = await render(
        JobApprovalEmail({
          jobTitle: info.title,
          companyName: info.companyName ?? "",
          jobUrl,
        }) as React.ReactElement
      );
      await sendEmail({
        to: info.posterEmail,
        subject: `Your listing "${info.title}" is live on RoboJobs`,
        html,
      });
    } catch (err) {
      console.error("[adminApproveJob] email failed:", err);
    }
  }

  // Notify subscribers whose filters match this newly approved job
  await notifyMatchingSubscribers(jobId);

  revalidatePath("/admin");
  revalidatePath("/employer");
}

export async function adminRejectJob(jobId: string, note: string): Promise<void> {
  await assertAdmin();

  const info = await getJobPosterEmail(jobId);

  await db
    .update(jobs)
    .set({ isActive: false, reviewStatus: "rejected", reviewNote: note })
    .where(eq(jobs.id, jobId));

  if (info?.posterEmail) {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000";
    try {
      const html = await render(
        JobRejectionEmail({
          jobTitle: info.title,
          companyName: info.companyName ?? "",
          rejectionNote: note,
          resubmitUrl: `${baseUrl}/post-job`,
        }) as React.ReactElement
      );
      await sendEmail({
        to: info.posterEmail,
        subject: `Action needed on your RoboJobs listing: "${info.title}"`,
        html,
      });
    } catch (err) {
      console.error("[adminRejectJob] email failed:", err);
    }
  }

  revalidatePath("/admin");
  revalidatePath("/employer");
}

export async function adminTriggerSync(): Promise<Record<string, unknown>> {
  await assertAdmin();
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) throw new Error("CRON_SECRET not configured");

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000";
  const res = await fetch(`${baseUrl}/api/sync`, {
    cache: "no-store",
    headers: { Authorization: `Bearer ${cronSecret}` },
  });
  const data = (await res.json()) as Record<string, unknown>;
  if (!res.ok) throw new Error((data.error as string | undefined) ?? "Sync failed");
  revalidatePath("/admin");
  return data;
}

export async function adminTriggerDigest(): Promise<{ sent: number; skipped: number }> {
  await assertAdmin();
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) throw new Error("CRON_SECRET not configured");

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000";
  const res = await fetch(`${baseUrl}/api/alerts/send`, {
    cache: "no-store",
    headers: { Authorization: `Bearer ${cronSecret}` },
  });
  const data = (await res.json()) as { sent: number; skipped: number; error?: string };
  if (!res.ok) throw new Error(data.error ?? "Digest send failed");
  return data;
}

export async function adminDeleteUser(userId: string) {
  await assertAdmin();
  await db.delete(users).where(eq(users.id, userId));
  revalidatePath("/admin");
}

export async function adminUpdateCompany(
  companyId: string,
  data: { name: string; logoUrl: string | null; description: string | null; headquarters: string | null }
) {
  await assertAdmin();
  if (!data.name.trim()) throw new Error("Company name is required");
  await db.update(companies).set(data).where(eq(companies.id, companyId));
  revalidatePath("/admin");
  revalidatePath("/companies");
  revalidatePath(`/companies/${companyId}`);
}

export async function adminToggleCompanyFeatured(companyId: string, isFeatured: boolean) {
  await assertAdmin();
  await db.update(companies).set({ isFeatured }).where(eq(companies.id, companyId));
  revalidatePath("/admin");
  revalidatePath("/companies");
}

// ── Internal helpers ─────────────────────────────────────────────────────────

async function notifyMatchingSubscribers(jobId: string): Promise<void> {
  const rows = await db
    .select({ job: jobs, companyName: companies.name })
    .from(jobs)
    .leftJoin(companies, eq(jobs.companyId, companies.id))
    .where(eq(jobs.id, jobId))
    .limit(1);

  const row = rows[0];
  if (!row) return;

  const allAlerts = await db.query.jobAlerts.findMany({
    where: and(eq(jobAlerts.isVerified, true)),
  });

  if (allAlerts.length === 0) return;

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000";

  for (const alert of allAlerts) {
    try {
      const filters = parseAlertFilters(alert.filters);
      if (!jobMatchesFilters(row.job, filters)) continue;

      const digestJob: DigestJob = {
        title: row.job.title,
        companyName: row.companyName ?? "Unknown",
        location: row.job.location,
        isRemote: row.job.isRemote ?? false,
        experienceLevel: row.job.experienceLevel,
        applyUrl: row.job.applyUrl,
        slug: row.job.slug,
      };

      const html = await render(
        DigestEmail({
          jobs: [digestJob],
          frequency: "new",
          unsubscribeUrl: `${baseUrl}/alerts`,
          baseUrl,
        }) as React.ReactElement
      );

      await sendEmail({
        to: alert.email,
        subject: `New job match: ${row.job.title}`,
        html,
      });
    } catch (err) {
      console.error(`[notifyMatchingSubscribers] Failed for ${alert.email}:`, err);
    }
  }
}

function parseAlertFilters(raw: string): {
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

function jobMatchesFilters(
  job: typeof jobs.$inferSelect,
  filters: ReturnType<typeof parseAlertFilters>
): boolean {
  if (filters.remote && !job.isRemote) return false;

  if (filters.experienceLevel?.length) {
    if (!job.experienceLevel || !filters.experienceLevel.includes(job.experienceLevel)) {
      return false;
    }
  }

  if (filters.tags?.length) {
    const jobTags = job.tags ?? [];
    const hasOverlap = filters.tags.some((t) => jobTags.includes(t));
    if (!hasOverlap) return false;
  }

  if (filters.query) {
    const q = filters.query.toLowerCase();
    const inTitle = job.title?.toLowerCase().includes(q) ?? false;
    const inDesc = job.description?.toLowerCase().includes(q) ?? false;
    if (!inTitle && !inDesc) return false;
  }

  return true;
}
