"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Eye, Trash2, PlusCircle, ToggleLeft, ToggleRight, Clock, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toggleJobActive, deleteJob } from "./actions";
import type { JobWithCompany } from "@/lib/queries/jobs";

type StatusVariant = "active" | "inactive" | "pending" | "rejected";

function statusBadge(job: JobWithCompany["job"]): { label: string; variant: StatusVariant } {
  if (job.source === "direct") {
    if (job.reviewStatus === "pending") return { label: "Pending Review", variant: "pending" };
    if (job.reviewStatus === "rejected") return { label: "Rejected", variant: "rejected" };
  }
  return job.isActive
    ? { label: "Active", variant: "active" }
    : { label: "Inactive", variant: "inactive" };
}

const BADGE_CLASSES: Record<StatusVariant, string> = {
  active: "border-green-200 bg-green-50 text-green-700",
  inactive: "border-border bg-muted/60 text-muted-foreground",
  pending: "border-amber-200 bg-amber-50 text-amber-700",
  rejected: "border-red-200 bg-red-50 text-red-700",
};

export default function EmployerDashboard({ jobs }: { jobs: JobWithCompany[] }) {
  const [pending, startTransition] = useTransition();
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  function handleToggle(jobId: string, current: boolean) {
    startTransition(() => toggleJobActive(jobId, !current));
  }

  function handleDelete(jobId: string) {
    if (confirmDelete !== jobId) {
      setConfirmDelete(jobId);
      return;
    }
    setConfirmDelete(null);
    startTransition(() => deleteJob(jobId));
  }

  const pendingCount = jobs.filter((j) => j.job.reviewStatus === "pending").length;
  const rejectedCount = jobs.filter((j) => j.job.reviewStatus === "rejected").length;

  return (
    <div className="mx-auto max-w-4xl px-6 py-10 sm:px-10">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Job Listings</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {jobs.length === 0
              ? "No listings yet."
              : `${jobs.length} listing${jobs.length !== 1 ? "s" : ""}${pendingCount > 0 ? ` · ${pendingCount} pending review` : ""}`}
          </p>
        </div>
        <Button render={<Link href="/post-job" />} nativeButton={false} size="sm" className="gap-1.5">
          <PlusCircle className="h-4 w-4" />
          Post a Job
        </Button>
      </div>

      {/* Status notice banners */}
      {pendingCount > 0 && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
          <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p className="text-sm text-amber-800">
            <span className="font-semibold">
              {pendingCount} listing{pendingCount !== 1 ? "s" : ""} under review.
            </span>{" "}
            Our team reviews submissions within 24 hours. You&apos;ll receive an email once approved
            or if any changes are needed.
          </p>
        </div>
      )}

      {rejectedCount > 0 && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <p className="text-sm text-red-800">
            <span className="font-semibold">
              {rejectedCount} listing{rejectedCount !== 1 ? "s" : ""} couldn&apos;t be approved.
            </span>{" "}
            See the feedback below, then{" "}
            <Link href="/post-job" className="font-semibold underline underline-offset-2">
              resubmit
            </Link>{" "}
            with the requested changes.
          </p>
        </div>
      )}

      {jobs.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border py-20 text-center">
          <p className="text-muted-foreground">You haven&apos;t posted any jobs yet.</p>
          <Button render={<Link href="/post-job" />} nativeButton={false} className="mt-4 gap-1.5">
            <PlusCircle className="h-4 w-4" />
            Post your first job
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {jobs.map(({ job, company }) => {
            const badge = statusBadge(job);
            const isPending = badge.variant === "pending";
            const isRejected = badge.variant === "rejected";

            return (
              <div key={job.id} className="overflow-hidden rounded-xl border border-border bg-card">
                <div className="flex items-start justify-between gap-4 px-5 py-4 transition-colors hover:bg-muted/30">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {job.isActive ? (
                        <Link href={`/jobs/${job.slug}`} className="font-semibold hover:text-primary">
                          {job.title}
                        </Link>
                      ) : (
                        <span className="font-semibold">{job.title}</span>
                      )}
                      <span
                        className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium ${BADGE_CLASSES[badge.variant]}`}
                      >
                        {badge.label}
                      </span>
                    </div>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      {company?.name ?? "—"} · {job.location}
                      {job.isRemote && " · Remote"}
                    </p>
                    <div className="mt-1.5 flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Eye className="h-3 w-3" />
                        {job.viewsCount ?? 0} views
                      </span>
                      <span>
                        Posted{" "}
                        {new Date(job.postedAt!).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    {/* Only show active toggle for approved/non-direct jobs */}
                    {!isPending && !isRejected && (
                      <button
                        onClick={() => handleToggle(job.id, job.isActive ?? false)}
                        disabled={pending}
                        title={job.isActive ? "Deactivate listing" : "Activate listing"}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
                      >
                        {job.isActive ? (
                          <ToggleRight className="h-5 w-5 text-primary" />
                        ) : (
                          <ToggleLeft className="h-5 w-5" />
                        )}
                      </button>
                    )}
                    <button
                      onClick={() => handleDelete(job.id)}
                      disabled={pending}
                      title={confirmDelete === job.id ? "Click again to confirm" : "Delete listing"}
                      className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors disabled:opacity-50 ${
                        confirmDelete === job.id
                          ? "bg-destructive/10 text-destructive hover:bg-destructive/20"
                          : "text-muted-foreground hover:bg-muted hover:text-destructive"
                      }`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Rejection note */}
                {isRejected && job.reviewNote && (
                  <div className="border-t border-red-100 bg-red-50/60 px-5 py-3">
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-red-700">
                      Feedback from our team
                    </p>
                    <p className="text-sm leading-6 text-red-800">{job.reviewNote}</p>
                    <Link
                      href="/post-job"
                      className="mt-2 inline-block text-xs font-semibold text-red-700 underline underline-offset-2 hover:text-red-900"
                    >
                      Resubmit with changes →
                    </Link>
                  </div>
                )}

                {/* Pending note */}
                {isPending && (
                  <div className="border-t border-amber-100 bg-amber-50/60 px-5 py-2.5">
                    <p className="text-xs text-amber-700">
                      Under review — you&apos;ll receive an email notification once a decision is made.
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
