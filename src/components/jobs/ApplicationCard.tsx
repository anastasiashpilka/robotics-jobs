"use client";

import { useState } from "react";
import Link from "next/link";
import { MapPin, Calendar, ExternalLink } from "lucide-react";
import type { ApplicationWithJob } from "@/lib/queries/job-applications";
import { APPLICATION_STATUSES } from "@/lib/queries/job-applications";
import type { ApplicationStatus } from "@/lib/queries/job-applications";
import type { ApplicationEvent } from "@/lib/db/schema";
import { CompanyLogo } from "@/components/ui/company-logo";

const STATUS_COLORS: Record<string, string> = {
  applied: "bg-blue-100 text-blue-700",
  interviewing: "bg-yellow-100 text-yellow-700",
  offer: "bg-green-100 text-green-700",
  rejected: "bg-red-100 text-red-700",
  withdrawn: "bg-gray-100 text-gray-600",
};

export default function ApplicationCard({
  data,
  events = [],
}: {
  data: ApplicationWithJob;
  events?: ApplicationEvent[];
}) {
  const { application, job, company } = data;
  const [status, setStatus] = useState(application.status as ApplicationStatus);
  const [saving, setSaving] = useState(false);

  async function handleStatusChange(next: ApplicationStatus) {
    setSaving(true);
    setStatus(next);
    await fetch(`/api/applications/${application.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    setSaving(false);
  }

  return (
    <div className="flex items-start gap-4 rounded-xl border bg-card px-5 py-4 shadow-sm">
      <CompanyLogo
        name={company?.name ?? "Company"}
        logoUrl={company?.logoUrl ?? null}
        size={40}
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <Link
              href={`/jobs/${job.slug}`}
              className="font-semibold hover:underline"
            >
              {job.title}
            </Link>
            {company && (
              <p className="text-sm text-muted-foreground">{company.name}</p>
            )}
          </div>
          <select
            value={status}
            onChange={(e) => handleStatusChange(e.target.value as ApplicationStatus)}
            disabled={saving}
            className="rounded-md border bg-background px-2 py-1 text-xs font-medium capitalize"
          >
            {APPLICATION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted-foreground">
          {job.location && (
            <span className="flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              {job.isRemote ? "Remote" : job.location}
            </span>
          )}
          <span className="flex items-center gap-1">
            <Calendar className="h-3 w-3" />
            Applied {new Date(application.appliedAt!).toLocaleDateString()}
          </span>
          {application.followUpDate && (
            <span className="flex items-center gap-1 text-amber-600">
              <Calendar className="h-3 w-3" />
              Follow up {new Date(application.followUpDate).toLocaleDateString()}
            </span>
          )}
        </div>

        {application.notes && (
          <p className="mt-2 text-xs text-muted-foreground line-clamp-2">
            {application.notes}
          </p>
        )}

        {events.length > 1 && (
          <div className="mt-3 flex flex-wrap gap-x-3 gap-y-0.5">
            {events.map((e, i) => (
              <span key={e.id} className="flex items-center gap-1 text-xs text-muted-foreground">
                {i > 0 && <span className="text-muted-foreground/40">→</span>}
                <span className="capitalize">{e.status}</span>
                <span className="text-muted-foreground/50">
                  {new Date(e.changedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                </span>
              </span>
            ))}
          </div>
        )}
      </div>

      <a
        href={`/jobs/${job.slug}`}
        className="shrink-0 text-muted-foreground hover:text-foreground"
        title="View job"
      >
        <ExternalLink className="h-4 w-4" />
      </a>
    </div>
  );
}
