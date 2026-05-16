"use client";

import { useState } from "react";

export default function AdminClient() {
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [secret, setSecret] = useState("");

  async function runSync() {
    if (!secret.trim()) {
      setError("Enter your CRON_SECRET to authorize");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch("/api/sync", {
        headers: { Authorization: `Bearer ${secret.trim()}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Sync failed");
      } else {
        setResult(data);
      }
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="max-w-2xl mx-auto px-4 py-16">
      <h1 className="text-2xl font-bold mb-2">Admin — Job Sync</h1>
      <p className="text-sm text-muted-foreground mb-8">
        Manually trigger a sync of all external job sources (Greenhouse, Lever,
        JSearch). Cron runs automatically every 4 hours in production.
      </p>

      <div className="flex gap-2 mb-4">
        <input
          type="password"
          placeholder="CRON_SECRET"
          value={secret}
          onChange={(e) => setSecret(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && runSync()}
          className="flex-1 rounded-lg border bg-background px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-ring"
        />
        <button
          onClick={runSync}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2 text-sm font-medium text-primary-foreground shadow-sm hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? (
            <>
              <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
              Syncing…
            </>
          ) : (
            "Run Sync"
          )}
        </button>
      </div>

      {error && (
        <div className="mt-4 rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {result && <SyncResult data={result} />}
    </main>
  );
}

function SyncResult({ data }: { data: Record<string, unknown> }) {
  const totals = data.totals as
    | { added: number; updated: number; deactivated: number }
    | undefined;

  return (
    <div className="mt-6 space-y-4">
      {totals && (
        <div className="grid grid-cols-4 gap-4">
          <StatCard label="Jobs Added" value={totals.added} color="teal" />
          <StatCard label="Jobs Updated" value={totals.updated} color="blue" />
          <StatCard label="Deactivated" value={totals.deactivated} color="orange" />
          <StatCard
            label="New Companies"
            value={(data.newCompanies as number) ?? 0}
            color="teal"
          />
        </div>
      )}

      <details className="rounded-lg border bg-muted/30 px-4 py-3">
        <summary className="cursor-pointer text-sm font-medium">
          Raw response ({(data.durationMs as number) ?? 0}ms)
        </summary>
        <pre className="mt-3 overflow-auto text-xs whitespace-pre-wrap break-all">
          {JSON.stringify(data, null, 2)}
        </pre>
      </details>
    </div>
  );
}

function StatCard({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: "teal" | "blue" | "orange";
}) {
  const colorClasses = {
    teal: "bg-teal-50 border-teal-200 text-teal-700",
    blue: "bg-blue-50 border-blue-200 text-blue-700",
    orange: "bg-orange-50 border-orange-200 text-orange-700",
  };
  return (
    <div className={`rounded-lg border px-4 py-3 text-center ${colorClasses[color]}`}>
      <div className="text-2xl font-bold">{value}</div>
      <div className="text-xs font-medium uppercase tracking-wide">{label}</div>
    </div>
  );
}
