import { NextRequest, NextResponse } from "next/server";
import { render } from "@react-email/render";
import { getResend, FROM_ADDRESS } from "@/lib/email/resend";
import JobSubmissionEmail from "@/lib/email/JobSubmissionEmail";
import AdminNotificationEmail from "@/lib/email/AdminNotificationEmail";
import { upsertCompanyByName } from "@/lib/queries/companies";
import { createDirectJob } from "@/lib/queries/jobs";
import type { ExperienceLevel, EmploymentType } from "@/lib/types";
import { auth } from "@/auth";

const ADMIN_EMAIL = "anastasia.shpilka06@gmail.com";

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    const body = await req.json();
    const {
      companyName,
      companyLogoUrl,
      companyWebsite,
      title,
      location,
      isRemote,
      description,
      salaryMin,
      salaryMax,
      experienceLevel,
      employmentType,
      categories,
      tags,
      applyUrl,
      contactEmail,
    } = body as Record<string, unknown>;

    if (
      typeof companyName !== "string" || !companyName.trim() ||
      typeof title !== "string" || !title.trim() ||
      typeof location !== "string" || !location.trim() ||
      typeof description !== "string" || !description.trim() ||
      typeof applyUrl !== "string" || !applyUrl.trim() ||
      typeof contactEmail !== "string" || !contactEmail.trim()
    ) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const companyId = await upsertCompanyByName(
      companyName.trim(),
      typeof companyLogoUrl === "string" ? companyLogoUrl.trim() || null : null,
      typeof companyWebsite === "string" ? companyWebsite.trim() || null : null
    );

    const job = await createDirectJob({
      companyId,
      title: title.trim(),
      location: location.trim(),
      isRemote: isRemote === true,
      description: description.trim(),
      salaryMin: typeof salaryMin === "number" ? salaryMin : null,
      salaryMax: typeof salaryMax === "number" ? salaryMax : null,
      experienceLevel: typeof experienceLevel === "string" ? experienceLevel as ExperienceLevel : null,
      employmentType: typeof employmentType === "string" ? employmentType as EmploymentType : null,
      categories: Array.isArray(categories) ? (categories as string[]) : [],
      tags: Array.isArray(tags) ? (tags as string[]) : [],
      applyUrl: applyUrl.trim(),
      postedByUserId: session?.user?.id ?? null,
    });

    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000";
    const previewUrl = `${baseUrl}/jobs/${job.slug}`;
    const resend = getResend();

    await Promise.allSettled([
      resend.emails.send({
        from: FROM_ADDRESS,
        to: contactEmail.trim(),
        subject: `Your listing "${title.trim()}" is under review`,
        html: await render(
          JobSubmissionEmail({ jobTitle: title.trim(), companyName: companyName.trim() })
        ),
      }),
      resend.emails.send({
        from: FROM_ADDRESS,
        to: ADMIN_EMAIL,
        subject: `New job submission: ${title.trim()} at ${companyName.trim()}`,
        html: await render(
          AdminNotificationEmail({
            jobTitle: title.trim(),
            companyName: companyName.trim(),
            contactEmail: contactEmail.trim(),
            previewUrl,
          })
        ),
      }),
    ]);

    return NextResponse.json({ success: true, slug: job.slug });
  } catch (err) {
    console.error("[POST /api/jobs]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
