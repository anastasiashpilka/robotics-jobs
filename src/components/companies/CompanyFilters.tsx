"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { COMPANY_CATEGORIES } from "@/lib/types";

const SORT_OPTIONS = [
  { value: "positions", label: "Most open positions" },
  { value: "alpha", label: "Alphabetical" },
  { value: "recent", label: "Most recently active" },
] as const;

export default function CompanyFilters({ sort }: { sort?: string }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const push = useCallback(
    (params: URLSearchParams) => {
      startTransition(() => router.push(`/companies?${params.toString()}`));
    },
    [router]
  );

  const setQuery = useCallback(
    (value: string | null) => {
      const params = new URLSearchParams(searchParams.toString());
      if (!value) params.delete("query");
      else params.set("query", value);
      push(params);
    },
    [searchParams, push]
  );

  const toggleCategory = useCallback(
    (value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      const existing = params.getAll("category");
      params.delete("category");
      if (existing.includes(value)) {
        existing.filter((v) => v !== value).forEach((v) => params.append("category", v));
      } else {
        [...existing, value].forEach((v) => params.append("category", v));
      }
      push(params);
    },
    [searchParams, push]
  );

  const setSort = useCallback(
    (value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value === "positions") params.delete("sort");
      else params.set("sort", value);
      push(params);
    },
    [searchParams, push]
  );

  const clearAll = useCallback(() => {
    startTransition(() => router.push("/companies"));
  }, [router]);

  const query = searchParams.get("query") ?? "";
  const categories = searchParams.getAll("category");
  const activeSort = searchParams.get("sort") ?? sort ?? "positions";
  const hasFilters = query !== "" || categories.length > 0 || (activeSort !== "positions");

  const [inputValue, setInputValue] = useState(query);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync input when URL resets externally (e.g. "Clear all")
  useEffect(() => {
    setInputValue(query);
  }, [query]);

  return (
    <div
      className={cn(
        "rounded-lg border border-border p-4 space-y-4",
        isPending && "pointer-events-none opacity-60"
      )}
    >
      <div className="flex items-center justify-between">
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

      <Separator />

      <div className="space-y-1.5">
        <Label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Sort by
        </Label>
        <Select value={activeSort} onValueChange={(v) => setSort(v ?? activeSort)}>
          <SelectTrigger className="h-9 text-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SORT_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Separator />

      <div className="space-y-1.5">
        <Label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Search
        </Label>
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            placeholder="Company name"
            className="h-9 pl-8 text-sm"
            value={inputValue}
            onChange={(e) => {
              const val = e.target.value;
              setInputValue(val);
              if (debounceRef.current) clearTimeout(debounceRef.current);
              debounceRef.current = setTimeout(() => setQuery(val || null), 300);
            }}
          />
        </div>
      </div>

      <Separator />

      <div className="space-y-2">
        <Label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Category
        </Label>
        <div className="space-y-1.5">
          {COMPANY_CATEGORIES.map(({ value, label }) => (
            <div key={value} className="flex items-center gap-2">
              <Checkbox
                id={`cat-${value}`}
                checked={categories.includes(value)}
                onCheckedChange={() => toggleCategory(value)}
              />
              <Label htmlFor={`cat-${value}`} className="cursor-pointer text-sm">
                {label}
              </Label>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
