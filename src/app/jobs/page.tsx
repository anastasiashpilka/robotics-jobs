import type { Metadata } from "next";
import { Suspense } from "react";
import { getJobs, parseJobFilters } from "@/lib/queries/jobs";
import { getSavedJobIds } from "@/lib/queries/saved-jobs";
import { auth } from "@/auth";
import JobFilters from "@/components/jobs/JobFilters";
import JobList from "@/components/jobs/JobList";
import SortSelect from "@/components/jobs/SortSelect";
import RecommendedJobs from "@/components/jobs/RecommendedJobs";

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const params = await searchParams;
  const filters = parseJobFilters(params);
  const sort = (params.sort as string) ?? "recent";
  const { count } = await getJobs(filters, sort);
  return {
    title: `Robotics Jobs — ${count} open positions`,
    description: `Browse ${count} open robotics engineering jobs. Filter by role, experience, skills, and more.`,
  };
}

export default async function JobsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const sort = (params.sort as string) ?? "recent";
  const filters = parseJobFilters(params);
  const page = filters.page ?? 1;
  const [{ jobs, count, totalPages }, session] = await Promise.all([
    getJobs(filters, sort),
    auth(),
  ]);
  const savedJobIds = session?.user?.id
    ? await getSavedJobIds(session.user.id)
    : [];

  // Build a searchParams string for pagination links (excludes 'page')
  const linkParams = new URLSearchParams();
  for (const [key, val] of Object.entries(params)) {
    if (key === "page") continue;
    if (Array.isArray(val)) {
      val.forEach((v) => linkParams.append(key, v));
    } else if (val) {
      linkParams.set(key, val);
    }
  }
  const searchParamsString = linkParams.toString();

  return (
    <div className="mx-auto max-w-screen-2xl px-6 py-8 sm:px-10">
      {/* Page header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">
          {count} open {count === 1 ? "position" : "positions"}
        </h1>
        <SortSelect currentSort={sort} />
      </div>

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        {/* Sidebar */}
        <aside className="w-full lg:sticky lg:top-24 lg:w-64 lg:shrink-0">
          <JobFilters />
        </aside>

        {/* Job list */}
        <main className="min-w-0 flex-1">
          {session?.user?.id && (
            <Suspense fallback={null}>
              <RecommendedJobs userId={session.user.id} />
            </Suspense>
          )}
          <JobList
            jobs={jobs}
            count={count}
            totalPages={totalPages}
            currentPage={page}
            searchParamsString={searchParamsString}
            savedJobIds={savedJobIds}
            isSignedIn={!!session}
          />
        </main>
      </div>
    </div>
  );
}
