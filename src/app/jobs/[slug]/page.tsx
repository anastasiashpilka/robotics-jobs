import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import {
  MapPin,
  Clock,
  Briefcase,
  DollarSign,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Bell,
  Users,
  Building2,
  Globe,
} from "lucide-react";
import { db } from "@/lib/db";
import { jobs } from "@/lib/db/schema";
import { CompanyLogo } from "@/components/ui/company-logo";
import { eq } from "drizzle-orm";
import { getJobBySlug, getSimilarJobs, getSalaryBenchmark } from "@/lib/queries/jobs";
import { CURRENCY_SYMBOLS } from "@/lib/types";
import { getCompanyJobCount } from "@/lib/queries/companies";
import { getUserProfile } from "@/lib/queries/user-profiles";
import { auth } from "@/auth";
import ViewTracker from "./ViewTracker";
import StickyApply from "./StickyApply";
import JobPrep from "@/components/jobs/JobPrep";

export const dynamic = "force-dynamic";

export async function generateStaticParams() {
  const slugs = await db
    .select({ slug: jobs.slug })
    .from(jobs)
    .where(eq(jobs.isActive, true));
  return slugs.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await getJobBySlug(slug);
  if (!data) return { title: "Job Not Found" };

  const { job, company } = data;
  const plainDesc = (job.description ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);

  return {
    title: `${job.title} at ${company?.name ?? "Unknown Company"}`,
    description: plainDesc,
    openGraph: {
      title: `${job.title} at ${company?.name ?? "Unknown Company"}`,
      description: plainDesc,
      type: "website",
    },
  };
}

const schemaEmploymentType: Record<string, string> = {
  "full-time": "FULL_TIME",
  "part-time": "PART_TIME",
  contract: "CONTRACTOR",
  internship: "INTERN",
};

function normalizeDescription(desc: string): string {
  // Greenhouse/Lever/Ashby return real HTML — detect by presence of block-level tags
  if (/<(p|ul|ol|li|h[1-6]|div|br)\b/i.test(desc)) {
    return desc;
  }
  // Plain text (Adzuna, JSearch): escape HTML chars then wrap in paragraphs
  const escaped = desc
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  const paragraphs = escaped
    .split(/\n{2,}/)
    .filter(Boolean)
    .map((chunk) => `<p>${chunk.replace(/\n/g, "<br />")}</p>`)
    .join("");
  return paragraphs || `<p>${escaped}</p>`;
}

const SOURCE_LABELS: Record<string, string> = {
  greenhouse: "Greenhouse",
  lever: "Lever",
  ashby: "Ashby",
  jsearch: "JSearch",
  adzuna: "Adzuna",
};

function formatSalary(min?: number | null, max?: number | null, currency?: string | null) {
  if (!min && !max) return null;
  const sym = CURRENCY_SYMBOLS[currency ?? "USD"] ?? "$";
  const fmt = (n: number) => `${sym}${Math.round(n / 1000)}k`;
  if (min && max) return `${fmt(min)} – ${fmt(max)}`;
  if (min) return `${fmt(min)}+`;
  return `up to ${fmt(max!)}`;
}

export default async function JobDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getJobBySlug(slug);
  if (!data) notFound();

  const { job, company } = data;

  const [session, similarJobs, jobCount, salaryBenchmark] = await Promise.all([
    auth(),
    getSimilarJobs(job.id, job.tags ?? [], 3),
    company ? getCompanyJobCount(company.id) : Promise.resolve(0),
    getSalaryBenchmark(job.tags ?? [], job.experienceLevel),
  ]);

  const profile = session?.user?.id ? await getUserProfile(session.user.id) : null;
  const userSkills = profile?.skills ?? [];
  const jobTags = job.tags ?? [];
  const matchedSkills = userSkills.filter((s) => jobTags.includes(s));
  const missingSkills = jobTags.filter((s) => !userSkills.includes(s)).slice(0, 6);
  const matchScore =
    jobTags.length > 0 ? Math.round((matchedSkills.length / jobTags.length) * 100) : 0;

  const salary = formatSalary(job.salaryMin, job.salaryMax, job.currency);

  const jsonLd = {
    "@context": "https://schema.org/",
    "@type": "JobPosting",
    title: job.title,
    description: job.description ?? "",
    datePosted: job.postedAt?.toISOString(),
    ...(job.expiresAt && { validThrough: job.expiresAt.toISOString() }),
    employmentType: job.employmentType
      ? (schemaEmploymentType[job.employmentType] ?? "FULL_TIME")
      : "FULL_TIME",
    hiringOrganization: {
      "@type": "Organization",
      name: company?.name ?? "",
      ...(company?.website && { sameAs: company.website }),
    },
    ...(job.location || job.isRemote
      ? {
          jobLocation: {
            "@type": "Place",
            address: {
              "@type": "PostalAddress",
              ...(job.location && { addressLocality: job.location }),
            },
          },
        }
      : {}),
    ...(job.isRemote && { jobLocationType: "TELECOMMUTE" }),
    ...(job.salaryMin && {
      baseSalary: {
        "@type": "MonetaryAmount",
        currency: job.currency ?? "USD",
        value: {
          "@type": "QuantitativeValue",
          minValue: job.salaryMin,
          maxValue: job.salaryMax ?? job.salaryMin,
          unitText: "YEAR",
        },
      },
    }),
  };

  const alertHref = `/alerts?${(job.tags ?? [])
    .slice(0, 3)
    .map((t) => `tags=${encodeURIComponent(t)}`)
    .join("&")}`;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ViewTracker jobId={job.id} />

      <div className="mx-auto max-w-screen-2xl px-6 py-8 sm:px-10">
        {/* Back */}
        <Link
          href="/jobs"
          className="mb-8 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" />
          Back to jobs
        </Link>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* ── Main column ──────────────────────────────── */}
          <div className="space-y-5 lg:col-span-8">
            {/* Hero card */}
            <div className="overflow-hidden rounded-2xl border border-border bg-card">
              {/* Accent strip */}
              <div className="h-1 bg-primary" />

              <div className="p-6 sm:p-8">
                {/* Logo + title block */}
                <div className="flex items-start gap-4">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted">
                    <CompanyLogo name={company?.name ?? "?"} logoUrl={company?.logoUrl} website={company?.website} size={64} />
                  </div>

                  <div className="min-w-0 flex-1">
                    {company ? (
                      <Link
                        href={`/companies/${company.slug}`}
                        className="text-sm font-medium text-muted-foreground hover:text-foreground"
                      >
                        {company.name}
                      </Link>
                    ) : (
                      <span className="text-sm text-muted-foreground">
                        Unknown Company
                      </span>
                    )}
                    <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                      {job.title}
                    </h1>
                  </div>
                </div>

                {/* Meta pills */}
                <div className="mt-5 flex flex-wrap gap-2">
                  {job.location && (
                    <MetaPill icon={<MapPin className="h-3.5 w-3.5" />}>
                      {job.location}
                    </MetaPill>
                  )}
                  {job.isRemote && (
                    <MetaPill
                      icon={<Globe className="h-3.5 w-3.5" />}
                      accent
                    >
                      Remote
                    </MetaPill>
                  )}
                  {job.employmentType && (
                    <MetaPill icon={<Briefcase className="h-3.5 w-3.5" />}>
                      {job.employmentType.replace("-", " ")}
                    </MetaPill>
                  )}
                  {job.experienceLevel && (
                    <MetaPill icon={<Users className="h-3.5 w-3.5" />}>
                      {job.experienceLevel}
                    </MetaPill>
                  )}
                  {salary && (
                    <MetaPill
                      icon={<DollarSign className="h-3.5 w-3.5" />}
                      accent
                    >
                      {salary}
                    </MetaPill>
                  )}
                  {job.postedAt && (
                    <MetaPill icon={<Clock className="h-3.5 w-3.5" />}>
                      {formatDistanceToNow(new Date(job.postedAt), {
                        addSuffix: true,
                      })}
                    </MetaPill>
                  )}
                </div>

                {/* Primary apply CTA */}
                <div className="mt-7">
                  <a
                    href={job.applyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl bg-primary px-7 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    Apply for this position
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </div>
              </div>
            </div>

            {/* Tags */}
            {(job.tags?.length ?? 0) > 0 && (
              <div className="rounded-2xl border border-border bg-card p-6">
                <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  Skills &amp; Technologies
                </h2>
                <div className="flex flex-wrap gap-2">
                  {job.tags!.map((tag) => (
                    <Link
                      key={tag}
                      href={`/jobs?tags=${encodeURIComponent(tag)}`}
                      className="inline-flex items-center rounded-lg border border-border bg-muted px-3 py-1.5 font-mono text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-primary/[0.06] hover:text-primary"
                    >
                      {tag}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Description */}
            {job.description && (
              <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
                <h2 className="mb-6 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  About this role
                </h2>
                <div
                  className="text-sm leading-7 text-foreground
                    [&_h1]:mb-3 [&_h1]:mt-7 [&_h1]:text-lg [&_h1]:font-bold
                    [&_h2]:mb-3 [&_h2]:mt-7 [&_h2]:text-base [&_h2]:font-semibold
                    [&_h3]:mb-2 [&_h3]:mt-5 [&_h3]:text-sm [&_h3]:font-semibold
                    [&_li]:my-0.5
                    [&_ol]:mb-4 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:space-y-1
                    [&_p]:mb-4 [&_p:last-child]:mb-0
                    [&_strong]:font-semibold
                    [&_ul]:mb-4 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1"
                  dangerouslySetInnerHTML={{ __html: normalizeDescription(job.description) }}
                />
                {job.source && job.source !== "direct" && job.sourceUrl && (
                  <div className="mt-5 flex items-center gap-1.5 border-t border-border pt-4 text-xs text-muted-foreground">
                    <span>Originally listed on</span>
                    <a
                      href={job.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 font-medium text-foreground hover:underline"
                    >
                      {SOURCE_LABELS[job.source] ?? job.source}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                )}
              </div>
            )}

            {/* Sticky apply — appears after user scrolls past the description */}
            <StickyApply
              applyUrl={job.applyUrl}
              jobTitle={`${job.title}${company ? ` at ${company.name}` : ""}`}
            />

            {/* Bottom apply CTA (mobile-friendly reinforcement) */}
            <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/5 to-background p-6 sm:hidden">
              <p className="mb-3 text-sm font-medium text-foreground">
                Ready to apply?
              </p>
              <a
                href={job.applyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Apply for this position
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* ── Sidebar ──────────────────────────────────── */}
          <div className="lg:col-span-4">
            <div className="sticky top-24 space-y-5">
              {/* Job fit & prep — only for signed-in users */}
              {session?.user?.id && (
                <JobPrep
                  jobId={job.id}
                  jobTitle={job.title}
                  companyName={company?.name ?? ""}
                  matchScore={matchScore}
                  matchedSkills={matchedSkills}
                  missingSkills={missingSkills}
                  salaryBenchmark={salaryBenchmark}
                  currency={job.currency ?? "USD"}
                />
              )}

              {/* Company card */}
              {company && (
                <div className="rounded-2xl border border-border bg-card p-5">
                  <h3 className="mb-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    About the company
                  </h3>
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted">
                      <CompanyLogo name={company.name} logoUrl={company.logoUrl} website={company.website} size={40} />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-foreground">
                        {company.name}
                      </p>
                      {company.sizeRange && (
                        <p className="text-xs text-muted-foreground">
                          {company.sizeRange} employees
                        </p>
                      )}
                    </div>
                  </div>

                  {company.headquarters && (
                    <div className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Building2 className="h-3.5 w-3.5 shrink-0" />
                      {company.headquarters}
                    </div>
                  )}

                  {company.description && (
                    <p className="mt-3 line-clamp-3 text-xs leading-5 text-muted-foreground">
                      {company.description}
                    </p>
                  )}

                  <Link
                    href={`/companies/${company.slug}`}
                    className="mt-4 flex items-center justify-between rounded-lg border border-border px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                  >
                    View all {jobCount} open role{jobCount !== 1 ? "s" : ""}
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </Link>
                </div>
              )}

              {/* Views */}
              {(job.viewsCount ?? 0) > 10 && (
                <div className="rounded-xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
                  👁 {job.viewsCount?.toLocaleString()} views
                </div>
              )}

              {/* Similar jobs */}
              {similarJobs.length > 0 && (
                <div className="rounded-2xl border border-border bg-card p-5">
                  <h3 className="mb-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    Similar roles
                  </h3>
                  <div className="space-y-3">
                    {similarJobs.map(({ job: sJob, company: sCo }) => (
                      <Link
                        key={sJob.id}
                        href={`/jobs/${sJob.slug}`}
                        className="flex items-start gap-3 rounded-xl border border-border p-3 transition-colors hover:bg-muted"
                      >
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted">
                          <CompanyLogo name={sCo?.name ?? "?"} logoUrl={sCo?.logoUrl} website={sCo?.website} size={32} />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-xs text-muted-foreground">
                            {sCo?.name}
                          </p>
                          <p className="truncate text-sm font-medium text-foreground">
                            {sJob.title}
                          </p>
                          {sJob.location && (
                            <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                              <MapPin className="h-2.5 w-2.5" />
                              {sJob.location}
                            </p>
                          )}
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Alert CTA */}
              <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5">
                <Bell className="mb-2 h-5 w-5 text-primary" />
                <h3 className="text-sm font-semibold text-foreground">
                  Get job alerts
                </h3>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  Be first to hear about similar roles at top robotics companies.
                </p>
                <Link
                  href={alertHref}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  Set up alert
                  <Bell className="h-3 w-3" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function MetaPill({
  icon,
  children,
  accent = false,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
  accent?: boolean;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium capitalize ${
        accent
          ? "border-primary/30 bg-primary/10 text-primary"
          : "border-border bg-muted text-foreground"
      }`}
    >
      {icon}
      {children}
    </span>
  );
}
