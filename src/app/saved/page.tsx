import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Bookmark } from "lucide-react";
import { auth } from "@/auth";
import { getSavedJobs } from "@/lib/queries/saved-jobs";
import JobCard from "@/components/jobs/JobCard";
import SimilarJobsRow from "@/components/jobs/SimilarJobsRow";

export const metadata: Metadata = {
  title: "Saved Jobs — RoboJobs",
  description: "Your saved robotics job listings.",
};

export default async function SavedJobsPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/sign-in?callbackUrl=/saved");
  }

  const savedJobs = await getSavedJobs(session.user.id);

  return (
    <div className="mx-auto max-w-screen-2xl px-6 py-8 sm:px-10">
      <div className="mb-6 flex items-center gap-3">
        <Bookmark className="h-5 w-5 text-teal-600" />
        <h1 className="text-xl font-semibold">
          Saved Jobs{savedJobs.length > 0 ? ` (${savedJobs.length})` : ""}
        </h1>
      </div>

      {savedJobs.length === 0 ? (
        <div className="flex flex-col items-center gap-4 py-24 text-center">
          <Bookmark className="h-12 w-12 text-muted-foreground/30" />
          <h2 className="text-xl font-semibold">No saved jobs yet</h2>
          <p className="max-w-xs text-sm text-muted-foreground">
            Bookmark jobs while browsing to keep track of roles you&apos;re interested in.
          </p>
          <Link
            href="/jobs"
            className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Browse open positions →
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {savedJobs.map((data) => (
            <div key={data.job.id}>
              <JobCard data={data} isSaved={true} isSignedIn={true} />
              <Suspense fallback={null}>
                <SimilarJobsRow jobId={data.job.id} tags={data.job.tags ?? []} />
              </Suspense>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
