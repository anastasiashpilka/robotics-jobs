"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { ChevronDown, ChevronUp, Pencil, Trash2, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EXPERIENCE_LEVELS } from "@/lib/types";
import type { JobAlert } from "@/lib/db/schema";
import { deleteAlert } from "@/app/alerts/actions";

type AlertFilters = {
  query?: string;
  remote?: boolean;
  experienceLevel?: string[];
  tags?: string[];
};

function expLabel(value: string): string {
  return EXPERIENCE_LEVELS.find((e) => e.value === value)?.label ?? value;
}

function AlertItem({ alert, onDeleted }: { alert: JobAlert; onDeleted: (id: string) => void }) {
  const [expanded, setExpanded] = useState(false);
  const [pending, startTransition] = useTransition();
  const [deleteError, setDeleteError] = useState("");

  const filters = JSON.parse(alert.filters ?? "{}") as AlertFilters;
  const hasFilters =
    filters.query ||
    filters.remote ||
    (filters.experienceLevel?.length ?? 0) > 0 ||
    (filters.tags?.length ?? 0) > 0;

  function handleDelete() {
    setDeleteError("");
    startTransition(async () => {
      const result = await deleteAlert(alert.id);
      if (result.error) {
        setDeleteError(result.error);
      } else {
        onDeleted(alert.id);
      }
    });
  }

  return (
    <div className="rounded-xl border border-border bg-card">
      {/* Header row */}
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-medium capitalize text-foreground">
            {alert.frequency}
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-medium shrink-0 ${
              alert.isVerified
                ? "bg-green-100 text-green-700"
                : "bg-yellow-100 text-yellow-700"
            }`}
          >
            {alert.isVerified ? "Active" : "Unverified"}
          </span>
          {!hasFilters && (
            <span className="truncate text-xs text-muted-foreground">All jobs</span>
          )}
          {filters.tags && filters.tags.length > 0 && (
            <span className="truncate text-xs text-muted-foreground">
              {filters.tags.slice(0, 2).join(", ")}
              {filters.tags.length > 2 && ` +${filters.tags.length - 2}`}
            </span>
          )}
        </div>
        {expanded ? (
          <ChevronUp className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        ) : (
          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        )}
      </button>

      {/* Expanded detail */}
      {expanded && (
        <div className="border-t border-border px-4 pb-4 pt-3 space-y-3">
          {filters.query && (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Keywords</p>
              <p className="mt-0.5 text-sm">{filters.query}</p>
            </div>
          )}

          {filters.remote && (
            <div>
              <Badge variant="outline" className="text-xs">Remote only</Badge>
            </div>
          )}

          {filters.experienceLevel && filters.experienceLevel.length > 0 && (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Experience</p>
              <div className="mt-1 flex flex-wrap gap-1">
                {filters.experienceLevel.map((lvl) => (
                  <Badge key={lvl} variant="secondary" className="text-xs">
                    {expLabel(lvl)}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {filters.tags && filters.tags.length > 0 && (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Tags</p>
              <div className="mt-1 flex flex-wrap gap-1">
                {filters.tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="text-xs">
                    {tag}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {!hasFilters && (
            <p className="text-sm text-muted-foreground">
              No filters — you&apos;ll receive all new robotics jobs.
            </p>
          )}

          <p className="text-xs text-muted-foreground/60">
            Subscribed{" "}
            {formatDistanceToNow(new Date(alert.createdAt!), { addSuffix: true })}
          </p>

          {deleteError && (
            <p className="text-xs text-destructive">{deleteError}</p>
          )}

          <div className="flex items-center gap-2">
            <Link
              href={`/alerts?edit=${alert.id}`}
              className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <Pencil className="h-3 w-3" />
              Edit
            </Link>
            <Button
              variant="destructive"
              size="sm"
              disabled={pending}
              onClick={handleDelete}
            >
              {pending ? (
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
              ) : (
                <Trash2 className="mr-1.5 h-3.5 w-3.5" />
              )}
              Delete
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AlertList({ initialAlerts }: { initialAlerts: JobAlert[] }) {
  const [alerts, setAlerts] = useState(initialAlerts);

  function handleDeleted(id: string) {
    setAlerts((prev) => prev.filter((a) => a.id !== id));
  }

  if (!alerts.length) return null;

  return (
    <div className="mt-8">
      <p className="mb-3 text-sm font-semibold">Your alerts</p>
      <div className="space-y-2">
        {alerts.map((alert) => (
          <AlertItem key={alert.id} alert={alert} onDeleted={handleDeleted} />
        ))}
      </div>
    </div>
  );
}
