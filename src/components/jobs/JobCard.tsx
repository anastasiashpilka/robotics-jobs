import Link from "next/link";
import { MapPin, Clock, ExternalLink } from "lucide-react";
import { CompanyLogo } from "@/components/ui/company-logo";
import { formatDistanceToNow } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { JobWithCompany } from "@/lib/queries/jobs";
import SaveButton from "./SaveButton";

type Props = { data: JobWithCompany; isSaved: boolean; isSignedIn: boolean };

export default function JobCard({ data: { job, company }, isSaved, isSignedIn }: Props) {
  const visibleTags = (job.tags ?? []).slice(0, 3);
  const extraCount = (job.tags?.length ?? 0) - visibleTags.length;
  const hasSalary = job.salaryMin || job.salaryMax;

  return (
    <div
      className={cn(
        "group relative rounded-xl border border-border bg-card p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-border/80 hover:shadow-lg hover:shadow-black/20",
        job.isFeatured && "border-primary/25 bg-primary/[0.03]"
      )}
    >
      {/* Featured accent bar */}
      {job.isFeatured && (
        <div className="absolute inset-y-0 left-0 w-0.5 rounded-l-xl bg-gradient-to-b from-primary/60 via-primary to-primary/60" />
      )}

      <div className="flex items-start justify-between gap-4">
        {/* Left: logo + info */}
        <div className="flex min-w-0 flex-1 items-start gap-3">
          {/* Company logo */}
          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted">
            <CompanyLogo
              name={company?.name ?? "?"}
              logoUrl={company?.logoUrl}
              size={44}
            />
          </div>

          {/* Job info */}
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground">{company?.name ?? "Unknown Company"}</p>
            <Link
              href={`/jobs/${job.slug}`}
              className="mt-0.5 block font-semibold leading-tight text-foreground transition-colors hover:text-primary"
            >
              {job.title}
            </Link>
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
            </div>
          </div>
        </div>

        {/* Save + Apply buttons */}
        <div className="flex shrink-0 items-center gap-1">
          <SaveButton jobId={job.id} initialSaved={isSaved} isSignedIn={isSignedIn} />
          <Button
            size="sm"
            variant={job.isFeatured ? "default" : "outline"}
            className="shrink-0 min-h-[40px]"
            render={<a href={job.applyUrl} target="_blank" rel="noopener noreferrer" />}
            nativeButton={false}
          >
            Apply <ExternalLink className="ml-1 h-3 w-3" />
          </Button>
        </div>
      </div>

      {/* Tags + salary + date row */}
      <div className="mt-3.5 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {visibleTags.map((tag) => (
            <Badge
              key={tag}
              variant="outline"
              className="border-border/60 text-xs font-normal text-muted-foreground"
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
              {job.salaryMin ? `$${Math.round(job.salaryMin / 1000)}k` : ""}
              {job.salaryMin && job.salaryMax ? "–" : ""}
              {job.salaryMax ? `$${Math.round(job.salaryMax / 1000)}k` : ""}
            </span>
          )}
          {job.postedAt && (
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="h-3 w-3" />
              {formatDistanceToNow(new Date(job.postedAt), { addSuffix: true })}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
