"use client";

import Link from "next/link";
import { MapPin, Clock } from "lucide-react";
import { CompanyLogo } from "@/components/ui/company-logo";
import { formatDistanceToNow } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { cn, getCurrencySymbol, isClosingSoon } from "@/lib/utils";
import type { JobWithCompany } from "@/lib/queries/jobs";
import SaveButton from "./SaveButton";

const SOURCE_LABELS: Partial<Record<string, string>> = {
  greenhouse: "Greenhouse",
  lever: "Lever",
  ashby: "Ashby",
  jsearch: "JSearch",
  adzuna: "Adzuna",
};

type Props = { data: JobWithCompany; isSaved: boolean; isSignedIn: boolean };

export default function JobCard({ data: { job, company }, isSaved, isSignedIn }: Props) {
  const visibleTags = (job.tags ?? []).slice(0, 2);
  const extraCount = (job.tags?.length ?? 0) - visibleTags.length;
  const hasSalary = job.salaryMin || job.salaryMax;

  return (
    <Link
      href={`/jobs/${job.slug}`}
      className={cn(
        "group relative block rounded-xl border border-border bg-card p-5 transition-all duration-200 hover:-translate-y-1",
        job.isFeatured
          ? "border-primary/25 shadow-sm shadow-primary/15 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/25"
          : "hover:border-border/80 hover:shadow-lg hover:shadow-black/10"
      )}
    >
      {/* Featured accent bar */}
      {job.isFeatured && (
        <div className="absolute inset-y-0 left-0 w-1 rounded-l-xl bg-gradient-to-b from-primary/60 via-primary to-primary/60" />
      )}

      <div className="flex items-start justify-between gap-4">
        {/* Left: logo + info */}
        <div className="flex min-w-0 flex-1 items-start gap-3">
          {/* Company logo */}
          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted">
            <CompanyLogo
              name={company?.name ?? "?"}
              logoUrl={company?.logoUrl}
              website={company?.website}
              size={44}
            />
          </div>

          {/* Job info */}
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground">{company?.name ?? "Unknown Company"}</p>
            <p className="mt-0.5 font-semibold leading-tight text-foreground transition-colors group-hover:text-primary">
              {job.title}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              {job.location && (
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <MapPin className="h-3 w-3" />
                  {job.location}
                </span>
              )}
              {job.isRemote && (
                <Badge variant="secondary" className="text-xs">
                  Remote
                </Badge>
              )}
              {isClosingSoon(job.expiresAt) && (
                <Badge variant="outline" className="border-amber-500/40 bg-amber-500/10 text-xs text-amber-600">
                  Closes soon
                </Badge>
              )}
            </div>
          </div>
        </div>

        {/* Save button */}
        <div
          className="shrink-0"
          onClick={(e) => e.preventDefault()}
        >
          <SaveButton jobId={job.id} initialSaved={isSaved} isSignedIn={isSignedIn} />
        </div>
      </div>

      {/* Tags + meta row */}
      <div className="mt-3.5 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {visibleTags.map((tag) => (
            <Badge
              key={tag}
              variant="outline"
              className="border-border/60 font-mono text-xs font-normal text-muted-foreground"
            >
              {tag}
            </Badge>
          ))}
          {extraCount > 0 && (
            <span className="text-xs text-muted-foreground">+{extraCount} more</span>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-3">
          {hasSalary && (
            <span className="text-sm font-semibold text-foreground">
              {(() => {
                const sym = getCurrencySymbol(job.currency);
                const fmt = (n: number) => `${sym}${Math.round(n / 1000)}k`;
                if (job.salaryMin && job.salaryMax) return `${fmt(job.salaryMin)}–${fmt(job.salaryMax)}`;
                if (job.salaryMin) return `${fmt(job.salaryMin)}+`;
                return `up to ${fmt(job.salaryMax!)}`;
              })()}
            </span>
          )}
          {job.postedAt && (
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="h-3 w-3" />
              {formatDistanceToNow(new Date(job.postedAt), { addSuffix: true })}
            </span>
          )}
          {SOURCE_LABELS[job.source ?? ""] && (
            <span className="text-xs text-muted-foreground/60">
              via {SOURCE_LABELS[job.source ?? ""]}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
