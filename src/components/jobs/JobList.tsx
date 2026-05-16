import Link from "next/link";
import { Button } from "@/components/ui/button";
import JobCard from "./JobCard";
import type { JobWithCompany } from "@/lib/queries/jobs";

type Props = {
  jobs: JobWithCompany[];
  count: number;
  totalPages: number;
  currentPage: number;
  searchParamsString: string;
  savedJobIds?: string[];
  isSignedIn?: boolean;
};

export default function JobList({
  jobs,
  count,
  totalPages,
  currentPage,
  searchParamsString,
  savedJobIds = [],
  isSignedIn = false,
}: Props) {
  const savedSet = new Set(savedJobIds);
  if (jobs.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 py-24 text-center">
        <span className="text-5xl">🤖</span>
        <h2 className="text-xl font-semibold">No matching jobs</h2>
        <p className="max-w-xs text-sm text-muted-foreground">
          Try removing some filters — for example, select more experience levels
          or clear the tag selection.
        </p>
        <Button variant="outline" size="sm" render={<Link href="/jobs" />} nativeButton={false}>
          Clear all filters
        </Button>
      </div>
    );
  }

  const buildHref = (page: number) => {
    const params = new URLSearchParams(searchParamsString);
    if (page <= 1) {
      params.delete("page");
    } else {
      params.set("page", String(page));
    }
    const qs = params.toString();
    return `/jobs${qs ? `?${qs}` : ""}`;
  };

  return (
    <div className="flex flex-col gap-3">
      {jobs.map((data) => (
        <JobCard
          key={data.job.id}
          data={data}
          isSaved={savedSet.has(data.job.id)}
          isSignedIn={isSignedIn}
        />
      ))}

      {totalPages > 1 && (
        <div className="mt-4 flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-sm text-muted-foreground">
            Page {currentPage} of {totalPages} ({count} total)
          </span>
          <div className="flex gap-2">
            {currentPage > 1 ? (
              <Button
                variant="outline"
                size="sm"
                render={<Link href={buildHref(currentPage - 1)} />}
                nativeButton={false}
              >
                ← Previous
              </Button>
            ) : (
              <Button variant="outline" size="sm" disabled>
                ← Previous
              </Button>
            )}
            {currentPage < totalPages ? (
              <Button
                variant="outline"
                size="sm"
                render={<Link href={buildHref(currentPage + 1)} />}
                nativeButton={false}
              >
                Next →
              </Button>
            ) : (
              <Button variant="outline" size="sm" disabled>
                Next →
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
