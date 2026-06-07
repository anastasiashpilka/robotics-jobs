import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SectionLink } from "@/components/ui/section-link";
import { StaggerChildren, StaggerItem } from "@/components/ui/fade-in";
import JobCard from "@/components/jobs/JobCard";
import { getFeaturedJobs } from "@/lib/queries/jobs";
import { auth } from "@/auth";
import { getSavedJobIds } from "@/lib/queries/saved-jobs";

export default async function FeaturedJobs() {
  const [featured, session] = await Promise.all([getFeaturedJobs(6), auth()]);
  const savedJobIds = session?.user?.id ? await getSavedJobIds(session.user.id) : [];
  const savedSet = new Set(savedJobIds);

  if (featured.length === 0) {
    return (
      <section className="py-20">
        <div className="mx-auto max-w-screen-2xl px-6 sm:px-10">
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-border bg-card py-16 text-center">
            <p className="text-sm text-muted-foreground">No featured positions right now.</p>
            <Button variant="outline" render={<Link href="/jobs" />} nativeButton={false}>
              Browse all open roles <ArrowRight className="ml-1.5 h-4 w-4" />
            </Button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-20">
      <div className="mx-auto max-w-screen-2xl px-6 sm:px-10">
        <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-heading text-2xl font-bold sm:text-3xl">Featured Opportunities</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Hand-picked roles from top robotics companies
            </p>
          </div>
          <SectionLink href="/jobs">View all jobs</SectionLink>
        </div>
        <StaggerChildren className="-mx-4 flex gap-4 overflow-x-auto px-4 pb-4 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 xl:grid-cols-3" staggerDelay={0.07}>
          {featured.map((item) => (
            <StaggerItem key={item.job.id} className="w-72 shrink-0 sm:w-auto">
              <JobCard
                data={item}
                isSaved={savedSet.has(item.job.id)}
                isSignedIn={!!session}
              />
            </StaggerItem>
          ))}
        </StaggerChildren>
        <div className="mt-8 flex justify-center">
          <Button variant="outline" render={<Link href="/jobs" />} nativeButton={false}>
            Explore all jobs <ArrowRight className="ml-1.5 h-4 w-4" />
          </Button>
        </div>
      </div>
    </section>
  );
}
