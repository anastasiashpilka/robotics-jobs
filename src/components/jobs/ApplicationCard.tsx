"use client";

import { useState } from "react";
import Link from "next/link";
import { MapPin, Calendar, ExternalLink, AlertCircle } from "lucide-react";
import type { ApplicationWithJob, ApplicationStatus } from "@/lib/types";
import { APPLICATION_STATUSES } from "@/lib/types";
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

const STATUS_SELECT_COLORS: Record<string, string> = {
  applied: "border-blue-200 bg-blue-50 text-blue-700",
  interviewing: "border-yellow-200 bg-yellow-50 text-yellow-700",
  offer: "border-green-200 bg-green-50 text-green-700",
  rejected: "border-red-200 bg-red-50 text-red-600",
  withdrawn: "border-gray-200 bg-gray-100 text-gray-600",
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
  const safeStatus = (APPLICATION_STATUSES as readonly string[]).includes(application.status)
    ? (application.status as ApplicationStatus)
    : "applied";
  const [status, setStatus] = useState<ApplicationStatus>(safeStatus);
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

  const overdue = isOverdue(application.followUpDate);

  return (
    <>
      {/* Status change modal */}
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

      <div className="rounded-xl border bg-card p-4 shadow-sm sm:p-5">
        {/* Row 1: logo + title + external link */}
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted sm:h-10 sm:w-10">
            <CompanyLogo
              name={company?.name ?? "Company"}
              logoUrl={company?.logoUrl ?? null}
              size={40}
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex min-w-0 items-start justify-between gap-2">
              <div className="min-w-0">
                <Link
                  href={`/jobs/${job.slug}`}
                  className="line-clamp-2 font-semibold leading-snug hover:underline sm:line-clamp-1"
                >
                  {job.title}
                </Link>
                {company && (
                  <p className="mt-0.5 truncate text-sm text-muted-foreground">{company.name}</p>
                )}
              </div>
              <a
                href={`/jobs/${job.slug}`}
                className="mt-0.5 shrink-0 text-muted-foreground transition-colors hover:text-foreground"
                title="View job posting"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>

        {/* Row 2: status select + meta pills */}
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
          <select
            value={status}
            onChange={(e) => openModal(e.target.value as ApplicationStatus)}
            disabled={saving}
            className={`rounded-full border px-2.5 py-1 text-xs font-semibold capitalize transition-opacity disabled:opacity-50 ${STATUS_SELECT_COLORS[status] ?? "border-border bg-muted text-foreground"}`}
          >
            {APPLICATION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </option>
            ))}
          </select>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
            {job.location && (
              <span className="flex items-center gap-1">
                <MapPin className="h-3 w-3 shrink-0" />
                {job.isRemote ? "Remote" : job.location}
              </span>
            )}
            <span className="flex items-center gap-1">
              <Calendar className="h-3 w-3 shrink-0" />
              {new Date(application.appliedAt!).toLocaleDateString()}
            </span>
            {application.followUpDate && (
              <span
                className={`flex items-center gap-1 ${
                  overdue ? "font-semibold text-red-600" : "text-amber-600"
                }`}
              >
                {overdue && <AlertCircle className="h-3 w-3 shrink-0" />}
                <Calendar className="h-3 w-3 shrink-0" />
                {overdue
                  ? `Follow up overdue · ${new Date(application.followUpDate).toLocaleDateString()}`
                  : `Follow up · ${new Date(application.followUpDate).toLocaleDateString()}`}
              </span>
            )}
          </div>
        </div>

        {/* Notes */}
        {application.notes && (
          <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">{application.notes}</p>
        )}

        {/* Events timeline */}
        {localEvents.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {localEvents.map((e, i) => (
              <span key={e.id} className="flex items-center gap-1 text-xs text-muted-foreground">
                {i > 0 && <span className="text-muted-foreground/30">›</span>}
                <span
                  className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium capitalize ${STATUS_COLORS[e.status] ?? "bg-muted text-foreground"}`}
                >
                  {e.status}
                </span>
                <span className="text-muted-foreground/50">
                  {formatDistanceToNow(new Date(e.changedAt), { addSuffix: true })}
                </span>
                {e.note && (
                  <span className="italic text-muted-foreground/70">&mdash; {e.note}</span>
                )}
              </span>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
