"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { Globe, MapPin, Search, SlidersHorizontal, Wifi, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetClose } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { LocationSuggestion } from "@/app/api/locations/route";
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

function LocationCombobox({
  value,
  jobQuery,
  onChange,
}: {
  value: string;
  jobQuery: string;
  onChange: (val: string | null) => void;
}) {
  const [inputValue, setInputValue] = useState(value);
  // Sync with URL param changes (e.g., "Clear all") using getDerived pattern
  const [prevPropValue, setPrevPropValue] = useState(value);
  if (value !== prevPropValue) {
    setPrevPropValue(value);
    setInputValue(value);
  }

  const [suggestions, setSuggestions] = useState<LocationSuggestion[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(false);
  const [focusedIdx, setFocusedIdx] = useState(-1);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Derive: only show dropdown when there's actual input text
  const isOpen = showDropdown && inputValue.trim().length > 0 && suggestions.length > 0;

  // Fetch suggestions with 280ms debounce — no synchronous setState calls
  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (!inputValue.trim()) return;
    setLoading(true);
    timerRef.current = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ q: inputValue.trim() });
        if (jobQuery) params.set("query", jobQuery);
        const res = await fetch(`/api/locations?${params}`);
        const data: LocationSuggestion[] = await res.json();
        setSuggestions(data);
        setShowDropdown(true);
        setFocusedIdx(-1);
      } finally {
        setLoading(false);
      }
    }, 280);
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [inputValue, jobQuery]);

  // Close on outside click
  useEffect(() => {
    function onOutside(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  function select(suggestion: LocationSuggestion) {
    setInputValue(suggestion.value);
    setShowDropdown(false);
    onChange(suggestion.value);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setFocusedIdx((i) => Math.min(i + 1, suggestions.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setFocusedIdx((i) => Math.max(i - 1, -1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (focusedIdx >= 0 && suggestions[focusedIdx]) {
        select(suggestions[focusedIdx]);
      } else {
        setShowDropdown(false);
        onChange(inputValue.trim() || null);
      }
    } else if (e.key === "Escape") {
      setShowDropdown(false);
    }
  }

  const SuggestionIcon = ({ type }: { type: LocationSuggestion["type"] }) => {
    if (type === "remote") return <Wifi className="h-3.5 w-3.5 shrink-0 text-emerald-500" />;
    if (type === "country") return <Globe className="h-3.5 w-3.5 shrink-0 text-blue-500" />;
    return <MapPin className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />;
  };

  return (
    <div ref={wrapperRef} className="relative">
      <div className="relative">
        <MapPin className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground pointer-events-none" />
        <Input
          placeholder="City, country, or Remote"
          className={cn("h-11 pl-8 text-sm lg:h-9", inputValue && "pr-7")}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => { if (suggestions.length > 0) setShowDropdown(true); }}
          onBlur={(e) => {
            setTimeout(() => {
              if (!wrapperRef.current?.contains(document.activeElement)) {
                setShowDropdown(false);
                onChange(e.target.value.trim() || null);
              }
            }, 150);
          }}
          aria-autocomplete="list"
          aria-expanded={isOpen}
          autoComplete="off"
        />
        {inputValue && (
          <button
            type="button"
            onClick={() => { setInputValue(""); setSuggestions([]); setShowDropdown(false); onChange(null); }}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground transition-colors hover:text-foreground"
            tabIndex={-1}
          >
            <X className="h-3 w-3" />
          </button>
        )}
      </div>

      {isOpen && (
        <div className="absolute top-full left-0 right-0 z-50 mt-1 overflow-hidden rounded-lg border border-border bg-popover shadow-lg">
          <ul role="listbox" className="py-1">
            {suggestions.map((s, i) => (
              <li
                key={s.value}
                role="option"
                aria-selected={i === focusedIdx}
                onMouseDown={(e) => { e.preventDefault(); select(s); }}
                onMouseEnter={() => setFocusedIdx(i)}
                className={cn(
                  "flex cursor-pointer items-center gap-2.5 px-3 py-2 text-sm transition-colors",
                  i === focusedIdx
                    ? "bg-accent text-accent-foreground"
                    : "text-foreground hover:bg-accent/50"
                )}
              >
                <SuggestionIcon type={s.type} />
                <span className="flex-1 truncate">{s.label}</span>
                <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                  {s.count} {s.count === 1 ? "job" : "jobs"}
                </span>
              </li>
            ))}
          </ul>
          {loading && (
            <div className="border-t border-border px-3 py-2 text-xs text-muted-foreground">
              Searching…
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function FilterPanel({ onClose }: { onClose?: () => void }) {
  const { searchParams, setFilter, toggleArray, clearAll, hasFilters, isPending } =
    useFilters();

  const query = searchParams.get("query") ?? "";
  const location = searchParams.get("location") ?? "";

  const [queryInput, setQueryInput] = useState(query);
  // Sync with URL param changes using getDerived pattern (avoids setState-in-effect)
  const [prevQuery, setPrevQuery] = useState(query);
  if (query !== prevQuery) {
    setPrevQuery(query);
    setQueryInput(query);
  }

  const remote = searchParams.get("remote") === "true";
  const experiences = searchParams.getAll("experience");
  const types = searchParams.getAll("type");
  const categories = searchParams.getAll("category");
  const tags = searchParams.getAll("tags");

  return (
    <div className={cn("space-y-5", isPending && "pointer-events-none opacity-60")}>
      {/* Header — desktop only (mobile uses sheet header) */}
      <div className="hidden items-center justify-between lg:flex">
        <span className="text-base font-semibold">Filters</span>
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

      {/* Location with autocomplete */}
      <div className="space-y-1.5">
        <Label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Location
        </Label>
        <LocationCombobox
          value={location}
          jobQuery={query}
          onChange={(val) => setFilter("location", val)}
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
