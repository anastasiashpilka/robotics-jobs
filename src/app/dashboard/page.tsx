import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { BriefcaseBusiness } from "lucide-react";
import { auth } from "@/auth";
import { getUserApplications, getApplicationEvents } from "@/lib/queries/job-applications";
import ApplicationCard from "@/components/jobs/ApplicationCard";
import { APPLICATION_STATUSES } from "@/lib/queries/job-applications";

export const metadata: Metadata = {
  title: "My Applications — RoboJobs",
  description: "Track your robotics job applications.",
};

const STATUS_LABELS: Record<string, string> = {
  applied: "Applied",
  interviewing: "Interviewing",
  offer: "Offer",
  rejected: "Rejected",
  withdrawn: "Withdrawn",
};

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/sign-in?callbackUrl=/dashboard");
  }

  const applications = await getUserApplications(session.user.id);

  const eventsMap = Object.fromEntries(
    await Promise.all(
      applications.map(async ({ application }) => [
        application.id,
        await getApplicationEvents(application.id),
      ])
    )
  );

  const grouped = APPLICATION_STATUSES.reduce(
    (acc, status) => {
      acc[status] = applications.filter((a) => a.application.status === status);
      return acc;
    },
    {} as Record<string, typeof applications>
  );

  return (
    <div className="mx-auto max-w-screen-2xl px-6 py-8 sm:px-10">
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <BriefcaseBusiness className="h-5 w-5 text-teal-600" />
          <h1 className="text-xl font-semibold">
            My Applications{applications.length > 0 ? ` (${applications.length})` : ""}
          </h1>
        </div>
        <Link
          href="/jobs"
          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Browse jobs →
        </Link>
      </div>

      {applications.length === 0 ? (
        <div className="flex flex-col items-center gap-4 py-24 text-center">
          <BriefcaseBusiness className="h-12 w-12 text-muted-foreground/30" />
          <h2 className="text-xl font-semibold">No applications yet</h2>
          <p className="max-w-xs text-sm text-muted-foreground">
            When you apply to jobs, they&apos;ll appear here so you can track your progress.
          </p>
          <Link
            href="/jobs"
            className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Browse open positions →
          </Link>
        </div>
      ) : (
        <div className="space-y-8">
          {APPLICATION_STATUSES.filter((s) => (grouped[s]?.length ?? 0) > 0).map((status) => (
            <div key={status}>
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                {STATUS_LABELS[status]} ({grouped[status].length})
              </h2>
              <div className="flex flex-col gap-3">
                {grouped[status].map((data) => (
                  <ApplicationCard
                    key={data.application.id}
                    data={data}
                    events={eventsMap[data.application.id] ?? []}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
