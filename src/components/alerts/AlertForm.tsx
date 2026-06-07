"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Bell, CheckCircle, AlertCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { POPULAR_TAGS, EXPERIENCE_LEVELS } from "@/lib/types";
import { updateAlert } from "@/app/alerts/actions";
import type { JobAlert } from "@/lib/db/schema";

type Status = "idle" | "loading" | "success" | "error";

type AlertFilters = {
  query?: string;
  remote?: boolean;
  experienceLevel?: string[];
  tags?: string[];
};

export default function AlertForm({ initialAlert }: { initialAlert?: JobAlert }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const verified = searchParams.get("verified");
  const urlError = searchParams.get("error");

  const isEditing = !!initialAlert;
  const initialFilters: AlertFilters = initialAlert
    ? (JSON.parse(initialAlert.filters ?? "{}") as AlertFilters)
    : {};

  const [email, setEmail] = useState("");
  const [query, setQuery] = useState(initialFilters.query ?? "");
  const [remote, setRemote] = useState(initialFilters.remote ?? false);
  const [frequency, setFrequency] = useState<"daily" | "weekly">((initialAlert?.frequency as "daily" | "weekly") ?? "weekly");
  const [selectedExperience, setSelectedExperience] = useState<string[]>(initialFilters.experienceLevel ?? []);
  const [selectedTags, setSelectedTags] = useState<string[]>(initialFilters.tags ?? []);
  const [status, setStatus] = useState<Status>("idle");
  const [serverError, setServerError] = useState("");

  function toggleExperience(value: string) {
    setSelectedExperience((prev) =>
      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]
    );
  }

  function toggleTag(tag: string) {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");
    setServerError("");

    if (isEditing) {
      const result = await updateAlert(initialAlert.id, {
        frequency,
        filters: {
          query: query || undefined,
          remote: remote || undefined,
          experienceLevel: selectedExperience.length ? selectedExperience : undefined,
          tags: selectedTags.length ? selectedTags : undefined,
        },
      });

      if (result.error) {
        setServerError(result.error);
        setStatus("error");
      } else {
        setStatus("success");
      }
      return;
    }

    try {
      const res = await fetch("/api/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          frequency,
          filters: {
            query: query || undefined,
            remote: remote || undefined,
            experienceLevel: selectedExperience.length ? selectedExperience : undefined,
            tags: selectedTags.length ? selectedTags : undefined,
          },
        }),
      });

      if (res.ok) {
        setStatus("success");
      } else {
        const data = await res.json();
        setServerError(data.error ?? "Something went wrong.");
        setStatus("error");
      }
    } catch {
      setServerError("Network error. Please try again.");
      setStatus("error");
    }
  }

  if (verified === "true" || verified === "already") {
    return (
      <div className="flex flex-col items-center gap-4 rounded-xl border border-teal-200 bg-teal-50 px-8 py-12 text-center">
        <CheckCircle className="h-10 w-10 text-teal-500" />
        <h2 className="text-xl font-semibold text-teal-900">
          {verified === "already" ? "Already confirmed!" : "Alert confirmed!"}
        </h2>
        <p className="text-teal-700">
          You&apos;ll receive your first digest soon.
        </p>
      </div>
    );
  }

  if (urlError === "invalid") {
    return (
      <div className="flex flex-col items-center gap-4 rounded-xl border border-red-200 bg-red-50 px-8 py-12 text-center">
        <AlertCircle className="h-10 w-10 text-red-500" />
        <h2 className="text-xl font-semibold text-red-900">Invalid link</h2>
        <p className="text-red-700">
          This verification link is invalid or has already been used.
        </p>
      </div>
    );
  }

  if (status === "success") {
    if (isEditing) {
      return (
        <div className="flex flex-col items-center gap-4 rounded-xl border border-teal-200 bg-teal-50 px-8 py-12 text-center">
          <CheckCircle className="h-10 w-10 text-teal-500" />
          <h2 className="text-xl font-semibold text-teal-900">Alert updated!</h2>
          <p className="text-teal-700">Your alert preferences have been saved.</p>
          <button
            type="button"
            onClick={() => router.push("/alerts")}
            className="mt-2 text-sm font-medium text-teal-800 underline underline-offset-2 hover:text-teal-600"
          >
            ← Back to alerts
          </button>
        </div>
      );
    }
    return (
      <div className="flex flex-col items-center gap-4 rounded-xl border border-teal-200 bg-teal-50 px-8 py-12 text-center">
        <CheckCircle className="h-10 w-10 text-teal-500" />
        <h2 className="text-xl font-semibold text-teal-900">Check your inbox</h2>
        <p className="text-teal-700">
          We sent a confirmation link to <strong>{email}</strong>. Click it to
          activate your alert.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {/* Email — hidden in edit mode (can't change the email of an existing alert) */}
      {!isEditing && (
        <div className="space-y-2">
          <Label htmlFor="email">Email address</Label>
          <Input
            id="email"
            type="email"
            required
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
      )}

      {isEditing && (
        <p className="text-sm text-muted-foreground">
          Editing alert for <span className="font-medium text-foreground">{initialAlert.email}</span>
        </p>
      )}

      {/* Keywords */}
      <div className="space-y-2">
        <Label htmlFor="query">Keywords (optional)</Label>
        <Input
          id="query"
          type="text"
          placeholder="e.g. SLAM engineer, perception"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {/* Remote */}
      <div className="flex items-center gap-3">
        <Checkbox
          id="remote"
          checked={remote}
          onCheckedChange={(v) => setRemote(v === true)}
        />
        <Label htmlFor="remote" className="cursor-pointer font-normal">
          Remote only
        </Label>
      </div>

      {/* Experience level */}
      <div className="space-y-3">
        <Label>Experience level</Label>
        <div className="flex flex-wrap gap-2">
          {EXPERIENCE_LEVELS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              onClick={() => toggleExperience(value)}
              className="focus:outline-none"
            >
              <Badge
                variant={selectedExperience.includes(value) ? "default" : "outline"}
                className="cursor-pointer text-sm"
              >
                {label}
              </Badge>
            </button>
          ))}
        </div>
      </div>

      {/* Tags */}
      <div className="space-y-3">
        <Label>Technologies / tags</Label>
        <div className="flex flex-wrap gap-2">
          {POPULAR_TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => toggleTag(tag)}
              className="focus:outline-none"
            >
              <Badge
                variant={selectedTags.includes(tag) ? "default" : "outline"}
                className="cursor-pointer text-sm"
              >
                {tag}
              </Badge>
            </button>
          ))}
        </div>
      </div>

      {/* Frequency */}
      <div className="space-y-3">
        <Label>Frequency</Label>
        <div className="flex gap-3">
          {(["daily", "weekly"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFrequency(f)}
              className="focus:outline-none"
            >
              <Badge
                variant={frequency === f ? "default" : "outline"}
                className="cursor-pointer text-sm capitalize"
              >
                {f}
              </Badge>
            </button>
          ))}
        </div>
      </div>

      {serverError && (
        <p className="text-sm text-destructive">{serverError}</p>
      )}

      <div className="flex items-center gap-3">
        <Button
          type="submit"
          disabled={status === "loading"}
          className="w-full sm:w-auto"
        >
          {status === "loading" ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Bell className="mr-2 h-4 w-4" />
          )}
          {isEditing ? "Save changes" : "Create alert"}
        </Button>
        {isEditing && (
          <button
            type="button"
            onClick={() => router.push("/alerts")}
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
