import { getJobStats } from "@/lib/queries/jobs";
import { getCompanyStats } from "@/lib/queries/companies";

export default async function StatsBar() {
  const [jobStats, companyCount] = await Promise.all([
    getJobStats(),
    getCompanyStats(),
  ]);

  if (jobStats.total === 0) return null;

  return (
    <section aria-label="Job board statistics" className="border-b border-border bg-muted/30 py-4">
      <p className="mx-auto max-w-screen-2xl px-6 text-center text-sm text-muted-foreground sm:px-10">
        <span className="font-semibold text-foreground">
          {jobStats.total.toLocaleString()}
        </span>{" "}
        open jobs{" · "}
        <span className="font-semibold text-foreground">
          {companyCount.toLocaleString()}
        </span>{" "}
        companies{" · "}
        <span className="font-semibold text-foreground">
          {jobStats.recentlyAdded.toLocaleString()}
        </span>{" "}
        added this week
      </p>
    </section>
  );
}
