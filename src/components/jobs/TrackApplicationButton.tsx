"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, ClipboardList } from "lucide-react";

export default function TrackApplicationButton({
  jobId,
  existingApplicationId,
}: {
  jobId: string;
  existingApplicationId?: string | null;
}) {
  const [tracked, setTracked] = useState(!!existingApplicationId);
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit() {
    setSaving(true);
    const res = await fetch("/api/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jobId,
        notes: notes.trim() || undefined,
        followUpDate: followUpDate || undefined,
      }),
    });
    setSaving(false);
    if (res.ok) {
      setTracked(true);
      setOpen(false);
    }
  }

  if (tracked) {
    return (
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 rounded-xl border border-green-200 bg-green-50 px-5 py-3 text-sm font-semibold text-green-700 transition-colors hover:bg-green-100"
      >
        <CheckCircle2 className="h-4 w-4" />
        Tracked in My Applications
      </Link>
    );
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-xl border border-border px-5 py-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <ClipboardList className="h-4 w-4" />
        Track application
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-xl">
            <h3 className="mb-1 font-semibold">Log this application</h3>
            <p className="mb-4 text-sm text-muted-foreground">
              Track your progress in My Applications.
            </p>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Notes <span className="font-normal">(optional)</span>
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Applied via LinkedIn, referral from..."
                  rows={3}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Follow-up date <span className="font-normal">(optional)</span>
                </label>
                <input
                  type="date"
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => setOpen(false)}
                className="rounded-lg px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-muted"
              >
                Cancel
              </button>
              <button
                onClick={submit}
                disabled={saving}
                className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
              >
                {saving ? "Saving…" : "Log application"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
