"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { MapPin, ExternalLink, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { EXPERIENCE_LEVELS, EMPLOYMENT_TYPES } from "@/lib/types";
import type { Job } from "@/lib/db/schema";

type Props = {
  jobs: Job[];
};

export default function CompanyJobFilters({ jobs }: Props) {
  const [experiences, setExperiences] = useState<string[]>([]);
  const [types, setTypes] = useState<string[]>([]);

  const toggle = (arr: string[], value: string, set: (v: string[]) => void) =>
    set(arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value]);

  const filtered = useMemo(
    () =>
      jobs.filter((job) => {
        if (experiences.length > 0 && !experiences.includes(job.experienceLevel ?? ""))
          return false;
        if (types.length > 0 && !types.includes(job.employmentType ?? "")) return false;
        return true;
      }),
    [jobs, experiences, types]
  );

  const hasFilters = experiences.length > 0 || types.length > 0;

  if (jobs.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        No open positions right now.
      </p>
    );
  }

  return (
    <div>
      {/* Filter chips */}
      <div className="mb-4 flex flex-wrap gap-2">
        {EXPERIENCE_LEVELS.map(({ value, label }) => (
          <button
            key={value}
            onClick={() => toggle(experiences, value, setExperiences)}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              experiences.includes(value)
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-background text-foreground hover:bg-muted"
            )}
          >
            {label}
          </button>
        ))}
        {EMPLOYMENT_TYPES.map(({ value, label }) => (
          <button
            key={value}
            onClick={() => toggle(types, value, setTypes)}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              types.includes(value)
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-background text-foreground hover:bg-muted"
            )}
          >
            {label}
          </button>
        ))}
        {hasFilters && (
          <button
            onClick={() => {
              setExperiences([]);
              setTypes([]);
            }}
            className="flex items-center gap-1 rounded-full border border-border px-3 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            <X className="h-3 w-3" />
            Clear
          </button>
        )}
      </div>

      {/* Job rows */}
      {filtered.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          No jobs match the selected filters.
        </p>
      ) : (
        <div className="space-y-2">
          {filtered.map((job) => (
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
      )}
    </div>
  );
}
