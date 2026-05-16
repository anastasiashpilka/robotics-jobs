"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState, useTransition } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetClose } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  EXPERIENCE_LEVELS,
  EMPLOYMENT_TYPES,
  JOB_CATEGORIES,
  POPULAR_TAGS,
} from "@/lib/types";

function useFilters() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const push = useCallback(
    (params: URLSearchParams) => {
      params.delete("page");
      startTransition(() => router.push(`/jobs?${params.toString()}`));
    },
    [router]
  );

  const setFilter = useCallback(
    (key: string, value: string | null) => {
      const params = new URLSearchParams(searchParams.toString());
      if (!value) {
        params.delete(key);
      } else {
        params.set(key, value);
      }
      push(params);
    },
    [searchParams, push]
  );

  const toggleArray = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      const existing = params.getAll(key);
      params.delete(key);
      if (existing.includes(value)) {
        existing.filter((v) => v !== value).forEach((v) => params.append(key, v));
      } else {
        [...existing, value].forEach((v) => params.append(key, v));
      }
      push(params);
    },
    [searchParams, push]
  );

  const clearAll = useCallback(() => {
    startTransition(() => router.push("/jobs"));
  }, [router]);

  const activeCount = searchParams
    .toString()
    .split("&")
    .filter((p) => !p.startsWith("sort=") && !p.startsWith("page=") && p !== "")
    .length;

  const hasFilters = activeCount > 0;

  return { searchParams, setFilter, toggleArray, clearAll, hasFilters, activeCount, isPending };
}

function FilterPanel({ onClose }: { onClose?: () => void }) {
  const { searchParams, setFilter, toggleArray, clearAll, hasFilters, isPending } =
    useFilters();

  const query = searchParams.get("query") ?? "";
  const location = searchParams.get("location") ?? "";

  const [queryInput, setQueryInput] = useState(query);
  const [locationInput, setLocationInput] = useState(location);

  useEffect(() => { setQueryInput(query); }, [query]);
  useEffect(() => { setLocationInput(location); }, [location]);

  const remote = searchParams.get("remote") === "true";
  const experiences = searchParams.getAll("experience");
  const types = searchParams.getAll("type");
  const categories = searchParams.getAll("category");
  const tags = searchParams.getAll("tags");

  return (
    <div className={cn("space-y-5", isPending && "pointer-events-none opacity-60")}>
      {/* Header — desktop only (mobile uses sheet header) */}
      <div className="hidden items-center justify-between lg:flex">
        <span className="text-sm font-semibold">Filters</span>
        {hasFilters && (
          <button
            onClick={clearAll}
            className="flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            <X className="h-3 w-3" />
            Clear all
          </button>
        )}
      </div>

      <Separator className="hidden lg:block" />

      {/* Search */}
      <div className="space-y-1.5">
        <Label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Search
        </Label>
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Job title or keyword"
            className="h-11 pl-8 text-sm lg:h-9"
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") setFilter("query", e.currentTarget.value || null);
            }}
            onBlur={(e) => setFilter("query", e.currentTarget.value || null)}
          />
        </div>
      </div>

      {/* Location */}
      <div className="space-y-1.5">
        <Label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Location
        </Label>
        <Input
          placeholder="City, state, or country"
          className="h-11 text-sm lg:h-9"
          value={locationInput}
          onChange={(e) => setLocationInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") setFilter("location", e.currentTarget.value || null);
          }}
          onBlur={(e) => setFilter("location", e.currentTarget.value || null)}
        />
      </div>

      {/* Remote toggle */}
      <label className="flex min-h-[44px] cursor-pointer items-center gap-3">
        <Checkbox
          id="remote"
          checked={remote}
          onCheckedChange={(checked) => setFilter("remote", checked ? "true" : null)}
        />
        <span className="text-sm">Remote only</span>
      </label>

      <Separator />

      {/* Experience level */}
      <div className="space-y-2">
        <Label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Experience level
        </Label>
        <div className="space-y-0.5">
          {EXPERIENCE_LEVELS.map(({ value, label }) => (
            <label
              key={value}
              className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-lg px-1 transition-colors hover:bg-muted lg:min-h-[36px]"
            >
              <Checkbox
                id={`exp-${value}`}
                checked={experiences.includes(value)}
                onCheckedChange={() => toggleArray("experience", value)}
              />
              <span className="text-sm">{label}</span>
            </label>
          ))}
        </div>
      </div>

      <Separator />

      {/* Employment type */}
      <div className="space-y-2">
        <Label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Type
        </Label>
        <div className="space-y-0.5">
          {EMPLOYMENT_TYPES.map(({ value, label }) => (
            <label
              key={value}
              className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-lg px-1 transition-colors hover:bg-muted lg:min-h-[36px]"
            >
              <Checkbox
                id={`type-${value}`}
                checked={types.includes(value)}
                onCheckedChange={() => toggleArray("type", value)}
              />
              <span className="text-sm">{label}</span>
            </label>
          ))}
        </div>
      </div>

      <Separator />

      {/* Category chips */}
      <div className="space-y-2">
        <Label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Category
        </Label>
        <div className="flex flex-wrap gap-2">
          {JOB_CATEGORIES.map(({ value, label, icon }) => (
            <button
              key={value}
              onClick={() => toggleArray("category", value)}
              className={cn(
                "min-h-[36px] rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                categories.includes(value)
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background text-foreground hover:bg-muted"
              )}
            >
              {icon} {label}
            </button>
          ))}
        </div>
      </div>

      <Separator />

      {/* Popular tags */}
      <div className="space-y-2">
        <Label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Skills
        </Label>
        <div className="flex flex-wrap gap-1.5">
          {POPULAR_TAGS.map((tag) => (
            <button
              key={tag}
              onClick={() => toggleArray("tags", tag)}
              className={cn(
                "min-h-[32px] rounded-full border px-2.5 py-1 text-xs transition-colors",
                tags.includes(tag)
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background text-foreground hover:bg-muted"
              )}
            >
              {tag}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function JobFilters() {
  const [sheetOpen, setSheetOpen] = useState(false);
  const { activeCount, hasFilters, clearAll } = useFilters();

  return (
    <>
      {/* Desktop: always-visible sidebar */}
      <div className="hidden rounded-xl border border-border p-4 lg:block">
        <FilterPanel />
      </div>

      {/* Mobile: filter button + sheet drawer */}
      <div className="lg:hidden">
        <button
          onClick={() => setSheetOpen(true)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
        >
          <SlidersHorizontal className="h-4 w-4 text-muted-foreground" />
          Filters
          {activeCount > 0 && (
            <Badge className="ml-0.5 h-5 min-w-5 rounded-full px-1.5 text-xs">
              {activeCount}
            </Badge>
          )}
        </button>

        <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
          <SheetContent side="bottom" showCloseButton={false} className="h-[90dvh] gap-0 rounded-t-2xl p-0">
            {/* Drag handle */}
            <div className="flex justify-center pt-3 pb-1">
              <div className="h-1 w-10 rounded-full bg-muted-foreground/30" />
            </div>

            {/* Sheet header */}
            <div className="flex items-center justify-between border-b border-border px-5 py-3">
              <div className="flex items-center gap-2">
                <span className="text-base font-semibold">Filters</span>
                {activeCount > 0 && (
                  <Badge className="h-5 min-w-5 rounded-full px-1.5 text-xs">
                    {activeCount}
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-3">
                {hasFilters && (
                  <button
                    onClick={clearAll}
                    className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    Clear all
                  </button>
                )}
                <SheetClose
                  render={
                    <button className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground" />
                  }
                >
                  <X className="h-4 w-4" />
                  <span className="sr-only">Close</span>
                </SheetClose>
              </div>
            </div>

            {/* Scrollable filter body */}
            <div className="flex-1 overflow-y-auto px-5 py-5">
              <FilterPanel onClose={() => setSheetOpen(false)} />
            </div>

            {/* Sticky footer */}
            <div className="border-t border-border bg-background px-5 py-4">
              <SheetClose
                render={
                  <Button className="w-full" />
                }
              >
                Show results
              </SheetClose>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </>
  );
}
