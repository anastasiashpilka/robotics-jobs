import Link from "next/link";
import { getSimilarJobs } from "@/lib/queries/jobs";

export default async function SimilarJobsRow({
  jobId,
  tags,
}: {
  jobId: string;
  tags: string[];
}) {
  if (tags.length === 0) return null;
  const similar = await getSimilarJobs(jobId, tags, 3);
  if (similar.length === 0) return null;

  return (
    <div className="mt-2 rounded-xl border border-border/60 bg-muted/30 px-4 py-3">
      <p className="mb-2 text-xs font-medium text-muted-foreground">Similar roles</p>
      <div className="flex flex-col gap-1.5">
        {similar.map(({ job, company }) => (
          <Link
            key={job.id}
            href={`/jobs/${job.slug}`}
            className="flex items-center justify-between text-sm hover:text-primary"
          >
            <span className="truncate">{job.title}</span>
            <span className="ml-2 shrink-0 text-xs text-muted-foreground">
              {company?.name}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
