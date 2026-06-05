import type { Metadata } from "next";
import { Suspense } from "react";
import { Bell, CheckCircle, Zap, Shield } from "lucide-react";
import AlertForm from "@/components/alerts/AlertForm";
import { getAlertSubscriberCount } from "@/lib/queries/jobs";
import { getUserAlerts } from "@/lib/queries/job-alerts";
import { formatStat } from "@/lib/utils";
import { auth } from "@/auth";
import { formatDistanceToNow } from "date-fns";

export const metadata: Metadata = {
  title: "Job Alerts",
  description:
    "Get notified when new robotics jobs matching your criteria are posted.",
};

const benefits = [
  {
    icon: Zap,
    title: "Instant matching",
    desc: "Alerts fire the moment a matching job is posted — never be late again.",
  },
  {
    icon: Bell,
    title: "Your filters, your inbox",
    desc: "Pick skills, experience level, remote — only get what matters to you.",
  },
  {
    icon: Shield,
    title: "No spam, ever",
    desc: "One-click unsubscribe. We'll never sell your email.",
  },
  {
    icon: CheckCircle,
    title: "Daily or weekly",
    desc: "Choose a cadence that fits your job search rhythm.",
  },
];

export default async function AlertsPage() {
  const [session, subscriberCount] = await Promise.all([
    auth(),
    getAlertSubscriberCount().then(formatStat),
  ]);
  const userAlerts = session?.user?.email
    ? await getUserAlerts(session.user.email)
    : [];
  return (
    <div className="md:flex md:h-[calc(100dvh-4rem)] md:overflow-hidden">
      {/* Left panel — context, always visible on tablet+ */}
      <div className="shrink-0 md:w-80 md:overflow-y-auto md:border-r md:border-border lg:w-96">
        <div className="px-6 py-12 sm:px-10 md:px-8 md:py-14 lg:px-12">
          {/* Icon + heading */}
          <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10">
            <Bell className="h-6 w-6 text-primary" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Job alerts
          </h1>
          <p className="mt-3 leading-relaxed text-muted-foreground">
            Get a digest of new robotics jobs matching your criteria, delivered
            to your inbox daily or weekly.
          </p>

          {/* Benefits list */}
          <ul className="mt-8 space-y-5">
            {benefits.map(({ icon: Icon, title, desc }) => (
              <li key={title} className="flex gap-4">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted">
                  <Icon className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{title}</p>
                  <p className="mt-0.5 text-sm text-muted-foreground">{desc}</p>
                </div>
              </li>
            ))}
          </ul>

          {/* User's existing alerts */}
          {userAlerts.length > 0 && (
            <div className="mt-8">
              <p className="mb-3 text-sm font-semibold">Your alerts</p>
              <div className="space-y-2">
                {userAlerts.map((alert) => {
                  const filters = JSON.parse(alert.filters ?? "{}") as Record<string, unknown>;
                  const tags = filters.tags as string[] | undefined;
                  return (
                    <div key={alert.id} className="rounded-xl border border-border bg-card px-4 py-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium capitalize text-foreground">
                          {alert.frequency}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                            alert.isVerified
                              ? "bg-green-100 text-green-700"
                              : "bg-yellow-100 text-yellow-700"
                          }`}
                        >
                          {alert.isVerified ? "Active" : "Unverified"}
                        </span>
                      </div>
                      {tags && tags.length > 0 && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          Tags: {tags.join(", ")}
                        </p>
                      )}
                      <p className="mt-1 text-xs text-muted-foreground/60">
                        Subscribed{" "}
                        {formatDistanceToNow(new Date(alert.createdAt!), { addSuffix: true })}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Social proof — only shown when count is meaningful */}
          {subscriberCount && (
            <div className="mt-10 rounded-xl border border-border bg-muted/40 px-4 py-4">
              <p className="text-sm text-muted-foreground">
                <span className="font-semibold text-foreground">{subscriberCount}</span>{" "}
                engineers already receive weekly robotics job digests.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Right panel — form, scrolls independently on tablet+ */}
      <div className="flex-1 md:overflow-y-auto">
        <div className="mx-auto max-w-xl px-6 py-12 sm:px-10 md:px-10 md:py-14">
          <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
            <h2 className="mb-6 text-lg font-semibold">Configure your alert</h2>
            <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
              <AlertForm />
            </Suspense>
          </div>
        </div>
      </div>
    </div>
  );
}
