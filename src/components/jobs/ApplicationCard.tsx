"use client";

import { useState } from "react";
import Link from "next/link";
import { MapPin, Calendar, ExternalLink, AlertCircle } from "lucide-react";
import type { ApplicationWithJob } from "@/lib/queries/job-applications";
import { APPLICATION_STATUSES } from "@/lib/queries/job-applications";
import type { ApplicationStatus } from "@/lib/queries/job-applications";
import type { ApplicationEvent } from "@/lib/db/schema";
import { CompanyLogo } from "@/components/ui/company-logo";
import { formatDistanceToNow } from "date-fns";

const STATUS_COLORS: Record<string, string> = {
  applied: "bg-blue-100 text-blue-700",
  interviewing: "bg-yellow-100 text-yellow-700",
  offer: "bg-green-100 text-green-700",
  rejected: "bg-red-100 text-red-700",
  withdrawn: "bg-gray-100 text-gray-600",
};

function isOverdue(date: Date | string | null | undefined): boolean {
  if (!date) return false;
  return new Date(date).getTime() < Date.now();
}

export default function ApplicationCard({
  data,
  events = [],
}: {
  data: ApplicationWithJob;
  events?: ApplicationEvent[];
}) {
  const { application, job, company } = data;
  const [status, setStatus] = useState(application.status as ApplicationStatus);
  const [localEvents, setLocalEvents] = useState<ApplicationEvent[]>(events);
  const [saving, setSaving] = useState(false);
  const [pendingStatus, setPendingStatus] = useState<ApplicationStatus | null>(null);
  const [note, setNote] = useState("");

  function openModal(next: ApplicationStatus) {
    setPendingStatus(next);
    setNote("");
  }

  async function confirmStatusChange() {
    if (!pendingStatus) return;
    setSaving(true);
    const prev = status;
    setStatus(pendingStatus);
    const res = await fetch(`/api/applications/${application.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: pendingStatus, note: note.trim() || undefined }),
    });
    if (res.ok) {
      setLocalEvents((ev) => [
        ...ev,
        {
          id: crypto.randomUUID(),
          applicationId: application.id,
          status: pendingStatus,
          note: note.trim() || null,
          changedAt: new Date(),
        } as ApplicationEvent,
      ]);
    } else {
      setStatus(prev);
    }
    setPendingStatus(null);
    setNote("");
    setSaving(false);
  }

  return (
    <>
      {pendingStatus && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-xl">
            <h3 className="mb-1 font-semibold">
              Change status to &ldquo;{pendingStatus}&rdquo;?
            </h3>
            <p className="mb-4 text-sm text-muted-foreground">
              Optional: add a note about this update.
            </p>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Recruiter called, scheduled for next week..."
              rows={3}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => setPendingStatus(null)}
                className="rounded-lg px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-muted"
              >
                Cancel
              </button>
              <button
                onClick={confirmStatusChange}
                disabled={saving}
                className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex items-start gap-4 rounded-xl border bg-card px-5 py-4 shadow-sm">
        <CompanyLogo
          name={company?.name ?? "Company"}
          logoUrl={company?.logoUrl ?? null}
          size={40}
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <Link href={`/jobs/${job.slug}`} className="font-semibold hover:underline">
                {job.title}
              </Link>
              {company && <p className="text-sm text-muted-foreground">{company.name}</p>}
            </div>
            <select
              value={status}
              onChange={(e) => openModal(e.target.value as ApplicationStatus)}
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
              <span
                className={`flex items-center gap-1 ${
                  isOverdue(application.followUpDate)
                    ? "font-semibold text-red-600"
                    : "text-amber-600"
                }`}
              >
                {isOverdue(application.followUpDate) && (
                  <AlertCircle className="h-3 w-3" />
                )}
                <Calendar className="h-3 w-3" />
                Follow up{" "}
                {isOverdue(application.followUpDate)
                  ? `overdue (${new Date(application.followUpDate).toLocaleDateString()})`
                  : new Date(application.followUpDate).toLocaleDateString()}
              </span>
            )}
          </div>

          {application.notes && (
            <p className="mt-2 text-xs text-muted-foreground line-clamp-2">
              {application.notes}
            </p>
          )}

          {localEvents.length > 0 && (
            <div className="mt-3 space-y-1.5">
              {localEvents.map((e, i) => (
                <div key={e.id} className="flex items-start gap-2 text-xs text-muted-foreground">
                  {i > 0 && <span className="mt-0.5 text-muted-foreground/40">→</span>}
                  <div className="flex flex-col gap-0.5">
                    <span className="flex items-center gap-1.5">
                      <span
                        className={`inline-block rounded-full px-1.5 py-0.5 text-[10px] font-medium capitalize ${STATUS_COLORS[e.status] ?? ""}`}
                      >
                        {e.status}
                      </span>
                      <span className="text-muted-foreground/60">
                        {formatDistanceToNow(new Date(e.changedAt), { addSuffix: true })}
                      </span>
                    </span>
                    {e.note && (
                      <span className="pl-1 italic text-muted-foreground/80">{e.note}</span>
                    )}
                  </div>
                </div>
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
    </>
  );
}
