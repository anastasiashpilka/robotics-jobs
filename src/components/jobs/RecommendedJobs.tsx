import Link from "next/link";
import { Sparkles } from "lucide-react";
import { CompanyLogo } from "@/components/ui/company-logo";
import { getRecommendedJobs } from "@/lib/queries/jobs";
import { getCurrencySymbol } from "@/lib/utils";

export default async function RecommendedJobs({ userId }: { userId: string }) {
  const recommended = await getRecommendedJobs(userId, 6);
  if (recommended.length === 0) return null;

  return (
    <div className="mb-6">
      <div className="mb-3 flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-primary" />
        <h2 className="text-sm font-semibold">Recommended for you</h2>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {recommended.map(({ job, company, matchedSkills }) => {
          const sym = getCurrencySymbol(job.currency);
          return (
            <Link
              key={job.id}
              href={`/jobs/${job.slug}`}
              className="group flex flex-col gap-2 rounded-xl border border-border bg-card p-4 transition-all hover:-translate-y-0.5 hover:border-border/80 hover:shadow-md"
            >
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted">
                  <CompanyLogo
                    name={company?.name ?? "?"}
                    logoUrl={company?.logoUrl}
                    website={company?.website}
                    size={32}
                  />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs text-muted-foreground">{company?.name}</p>
                  <p className="truncate text-sm font-semibold leading-tight group-hover:text-primary">
                    {job.title}
                  </p>
                </div>
              </div>
              {matchedSkills.length > 0 && (
                <p className="text-xs text-muted-foreground">
                  Matches: {matchedSkills.slice(0, 3).join(", ")}
                </p>
              )}
              {(job.salaryMin || job.salaryMax) && (
                <p className="text-xs font-semibold">
                  {job.salaryMin ? `${sym}${Math.round(job.salaryMin / 1000)}k` : ""}
                  {job.salaryMin && job.salaryMax ? "–" : ""}
                  {job.salaryMax ? `${sym}${Math.round(job.salaryMax / 1000)}k` : ""}
                </p>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
