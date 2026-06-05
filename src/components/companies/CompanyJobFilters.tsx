"use client";

import Link from "next/link";
import { MapPin, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Job } from "@/lib/db/schema";

type Props = {
  jobs: Job[];
};

export default function CompanyJobFilters({ jobs }: Props) {
  if (jobs.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        No open positions right now.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {jobs.map((job) => (
        <div
          key={job.id}
          className="flex items-center justify-between gap-4 rounded-lg border border-border p-4 transition-colors hover:bg-muted/50"
        >
          <div className="min-w-0 flex-1">
            <Link
              href={`/jobs/${job.slug}`}
              className="font-medium text-foreground hover:text-primary"
            >
              {job.title}
            </Link>
            <div className="mt-1 flex flex-wrap items-center gap-2">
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
              {job.employmentType && (
                <Badge variant="outline" className="text-xs capitalize">
                  {job.employmentType.replace("-", " ")}
                </Badge>
              )}
              {job.experienceLevel && (
                <Badge variant="outline" className="text-xs capitalize">
                  {job.experienceLevel}
                </Badge>
              )}
              {(job.salaryMin || job.salaryMax) && (
                <span className="text-xs font-medium text-foreground">
                  {job.salaryMin ? `$${Math.round(job.salaryMin / 1000)}k` : ""}
                  {job.salaryMin && job.salaryMax ? "–" : ""}
                  {job.salaryMax ? `$${Math.round(job.salaryMax / 1000)}k` : ""}
                </span>
              )}
            </div>
          </div>
          <a
            href={job.applyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-teal-700"
          >
            Apply
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      ))}
    </div>
  );
}
