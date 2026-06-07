import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import {
  MapPin,
  Users,
  Calendar,
  Building2,
  Bell,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import { db } from "@/lib/db";
import { companies } from "@/lib/db/schema";
import { getCompanyBySlug } from "@/lib/queries/companies";
import { getJobsByCompany } from "@/lib/queries/jobs";
import { CompanyLogo } from "@/components/ui/company-logo";
import { Badge } from "@/components/ui/badge";
import CompanyJobFilters from "@/components/companies/CompanyJobFilters";
import FollowCompanyButton from "@/components/companies/FollowCompanyButton";
import { COMPANY_CATEGORIES } from "@/lib/types";

export const revalidate = 3600;

export async function generateStaticParams() {
  const slugs = await db.select({ slug: companies.slug }).from(companies);
  return slugs.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const company = await getCompanyBySlug(slug);
  if (!company) return { title: "Company Not Found" };
  return {
    title: `${company.name} — Robotics Jobs`,
    description:
      company.description?.slice(0, 160) ??
      `Browse open robotics jobs at ${company.name}.`,
  };
}

const CATEGORY_LABEL = COMPANY_CATEGORIES.reduce<Record<string, string>>(
  (acc, c) => ({ ...acc, [c.value]: c.label }),
  {}
);

export default async function CompanyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const company = await getCompanyBySlug(slug);
  if (!company) notFound();

  const jobRows = await getJobsByCompany(company.id);
  const companyJobs = jobRows.map((r) => r.job);

  return (
    <div className="mx-auto max-w-screen-2xl px-6 py-8 sm:px-10">
      {/* Back */}
      <Link
        href="/companies"
        className="mb-8 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ChevronLeft className="h-4 w-4" />
        All companies
      </Link>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* ── Main column ──────────────────────────────── */}
        <div className="space-y-5 lg:col-span-8">
          {/* Header card */}
          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <div className="h-1 bg-teal-500" />
            <div className="p-6 sm:p-8">
              <div className="flex items-start gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted">
                  <CompanyLogo
                    name={company.name}
                    logoUrl={company.logoUrl}
                    website={company.website}
                    size={64}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                        {company.name}
                      </h1>
                      {company.website && (
                        <a
                          href={company.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1 inline-flex items-center gap-1 text-sm text-teal-600 hover:text-teal-700"
                        >
                          {company.website.replace(/^https?:\/\//, "")}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                    <FollowCompanyButton companyId={company.id} />
                  </div>
                </div>
              </div>

              {/* Meta pills */}
              <div className="mt-5 flex flex-wrap gap-2">
                {company.headquarters && (
                  <MetaPill icon={<MapPin className="h-3.5 w-3.5" />}>
                    {company.headquarters}
                  </MetaPill>
                )}
                {company.foundedYear && (
                  <MetaPill icon={<Calendar className="h-3.5 w-3.5" />}>
                    Founded {company.foundedYear}
                  </MetaPill>
                )}
                {company.sizeRange && (
                  <MetaPill icon={<Users className="h-3.5 w-3.5" />}>
                    {company.sizeRange} employees
                  </MetaPill>
                )}
              </div>

              {/* Category badges */}
              {(company.categories?.length ?? 0) > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {company.categories!.map((cat) => (
                    <Badge key={cat} variant="secondary">
                      {CATEGORY_LABEL[cat] ?? cat}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Description */}
          {company.description && (
            <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
              <h2 className="mb-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                About
              </h2>
              <p className="text-sm leading-7 text-foreground">{company.description}</p>
            </div>
          )}

          {/* Open positions */}
          <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
            <h2 className="mb-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              Open positions · {companyJobs.length}
            </h2>
            <CompanyJobFilters jobs={companyJobs} />
          </div>
        </div>

        {/* ── Sidebar ──────────────────────────────────── */}
        <div className="lg:col-span-4">
          <div className="sticky top-24 space-y-5">
            {/* Company details card */}
            <div className="rounded-2xl border border-border bg-card p-5">
              <h3 className="mb-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                Company details
              </h3>
              <div className="space-y-2.5 text-sm">
                {company.headquarters && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Building2 className="h-4 w-4 shrink-0" />
                    {company.headquarters}
                  </div>
                )}
                {company.foundedYear && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Calendar className="h-4 w-4 shrink-0" />
                    Founded {company.foundedYear}
                  </div>
                )}
                {company.sizeRange && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Users className="h-4 w-4 shrink-0" />
                    {company.sizeRange} employees
                  </div>
                )}
              </div>
              {company.website && (
                <a
                  href={company.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 flex items-center justify-between rounded-lg border border-border px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                  Visit website
                  <ExternalLink className="h-4 w-4 text-muted-foreground" />
                </a>
              )}
            </div>

            {/* Back to companies */}
            <Link
              href="/companies"
              className="flex items-center justify-between rounded-2xl border border-border bg-card px-5 py-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
            >
              Browse all companies
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </Link>

            {/* Alerts CTA */}
            <div className="rounded-2xl border border-teal-200 bg-teal-50 p-5">
              <Bell className="mb-2 h-5 w-5 text-teal-600" />
              <h3 className="text-sm font-semibold text-teal-900">Get job alerts</h3>
              <p className="mt-1 text-xs leading-5 text-teal-700">
                Be first to hear about new roles at {company.name}.
              </p>
              <Link
                href="/alerts"
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-700"
              >
                Set up alert
                <Bell className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MetaPill({
  icon,
  children,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-3 py-1.5 text-xs font-medium text-foreground">
      {icon}
      {children}
    </span>
  );
}
