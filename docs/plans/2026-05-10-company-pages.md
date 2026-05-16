# Company Pages Implementation Plan

**Goal:** Build `/companies` directory grid with sidebar filters and `/companies/[slug]` profile page with client-side-filtered job list.

**Architecture:** `/companies` is a SSR server component page with URL-driven sidebar filters (query + 8 category checkboxes). `/companies/[slug]` is ISR (`revalidate = 3600`) — company data and all its jobs are fetched at build time; a `"use client"` component filters the pre-loaded job list in memory using `useState`.

**Tech Stack:** Next.js 15 App Router, Drizzle ORM + Neon, Tailwind CSS v4, shadcn/ui, `next/image`, `lucide-react`

---

## File Map

| Action | File | Responsibility |
|---|---|---|
| Modify | `src/lib/queries/companies.ts` | Add `getCompanyJobCounts` batch query |
| Modify | `src/lib/queries/jobs.ts` | Add `getJobsByCompany(companyId)` — all jobs for one company, no pagination |
| Create | `src/components/companies/CompanyCard.tsx` | Card: logo, name, HQ, open roles link, category badges, Featured badge |
| Create | `src/components/companies/CompanyFilters.tsx` | `"use client"` sidebar: search input + 8 category checkboxes, URL-driven |
| Create | `src/app/companies/page.tsx` | SSR listing page: reads searchParams, fetches companies + job counts |
| Create | `src/app/companies/loading.tsx` | Skeleton grid matching 2–3 col layout |
| Create | `src/components/companies/CompanyJobFilters.tsx` | `"use client"` filter chips (experience + type) + filtered job row list |
| Create | `src/app/companies/[slug]/page.tsx` | ISR company detail: header, description, open positions, sidebar |

---

## Task 1: Add `getCompanyJobCounts` and `getJobsByCompany` query functions

**Files:**
- Modify: `src/lib/queries/companies.ts`
- Modify: `src/lib/queries/jobs.ts`

- [ ] **Step 1: Add `getCompanyJobCounts` to companies queries**

Open `src/lib/queries/companies.ts`. Add this import at the top (merge with existing imports — `inArray` is already imported, add `jobs` to the schema import):

```ts
import { db } from "@/lib/db";
import { companies, jobs } from "@/lib/db/schema";
import { eq, ilike, sql, desc, inArray, and } from "drizzle-orm";
import type { CompanyCategory } from "@/lib/types";
```

Add this function at the bottom of the file:

```ts
export async function getCompanyJobCounts(
  companyIds: string[]
): Promise<Record<string, number>> {
  if (companyIds.length === 0) return {};
  const rows = await db
    .select({
      companyId: jobs.companyId,
      count: sql<number>`cast(count(*) as int)`,
    })
    .from(jobs)
    .where(and(eq(jobs.isActive, true), inArray(jobs.companyId, companyIds)))
    .groupBy(jobs.companyId);
  return Object.fromEntries(
    rows
      .filter((r) => r.companyId !== null)
      .map((r) => [r.companyId!, r.count])
  );
}
```

- [ ] **Step 2: Add `getJobsByCompany` to jobs queries**

Open `src/lib/queries/jobs.ts`. Add this function at the bottom:

```ts
export async function getJobsByCompany(companyId: string) {
  return db
    .select({ job: jobs })
    .from(jobs)
    .where(and(eq(jobs.companyId, companyId), eq(jobs.isActive, true)))
    .orderBy(desc(jobs.postedAt));
}
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
cd /Users/anastasia/robotics-jobs && npm run build 2>&1 | tail -20
```

Expected: no TypeScript errors related to the new functions. Build may fail on missing page files — that's OK at this stage.

- [ ] **Step 4: Commit**

```bash
cd /Users/anastasia/robotics-jobs && git add src/lib/queries/companies.ts src/lib/queries/jobs.ts && git commit -m "feat: add getCompanyJobCounts batch query and getJobsByCompany"
```

---

## Task 2: Create `CompanyCard` component

**Files:**
- Create: `src/components/companies/CompanyCard.tsx`

- [ ] **Step 1: Create the file**

```tsx
import Link from "next/link";
import Image from "next/image";
import { MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { COMPANY_CATEGORIES } from "@/lib/types";
import type { Company } from "@/lib/db/schema";

type Props = {
  company: Company;
  jobCount: number;
};

const CATEGORY_LABEL = COMPANY_CATEGORIES.reduce<Record<string, string>>(
  (acc, c) => ({ ...acc, [c.value]: c.label }),
  {}
);

export default function CompanyCard({ company, jobCount }: Props) {
  const visibleCategories = (company.categories ?? []).slice(0, 3);
  const extraCount = (company.categories?.length ?? 0) - visibleCategories.length;

  return (
    <Card
      className={cn(
        "relative p-5 transition-shadow hover:shadow-md",
        company.isFeatured && "border-primary/40 bg-primary/[0.02]"
      )}
    >
      {company.isFeatured && (
        <span className="absolute right-3 top-3 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
          Featured
        </span>
      )}

      <div className="flex items-start gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted">
          {company.logoUrl ? (
            <Image
              src={company.logoUrl}
              alt={company.name}
              width={48}
              height={48}
              className="object-contain"
            />
          ) : (
            <span className="text-lg font-bold text-muted-foreground">
              {company.name[0]}
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <Link
            href={`/companies/${company.slug}`}
            className="font-semibold text-foreground hover:text-primary"
          >
            {company.name}
          </Link>
          {company.headquarters && (
            <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
              <MapPin className="h-3 w-3 shrink-0" />
              {company.headquarters}
            </p>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {visibleCategories.map((cat) => (
            <Badge key={cat} variant="secondary" className="text-xs">
              {CATEGORY_LABEL[cat] ?? cat}
            </Badge>
          ))}
          {extraCount > 0 && (
            <span className="text-xs text-muted-foreground">+{extraCount} more</span>
          )}
        </div>
        <Link
          href={`/companies/${company.slug}`}
          className="shrink-0 text-xs font-medium text-emerald-700 hover:text-emerald-800"
        >
          {jobCount} open {jobCount === 1 ? "role" : "roles"}
        </Link>
      </div>
    </Card>
  );
}
```

- [ ] **Step 2: Commit**

```bash
cd /Users/anastasia/robotics-jobs && git add src/components/companies/CompanyCard.tsx && git commit -m "feat: add CompanyCard component"
```

---

## Task 3: Create `CompanyFilters` client component

**Files:**
- Create: `src/components/companies/CompanyFilters.tsx`

- [ ] **Step 1: Create the file**

```tsx
"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useCallback, useTransition } from "react";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { COMPANY_CATEGORIES } from "@/lib/types";

export default function CompanyFilters() {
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

  const clearAll = useCallback(() => {
    startTransition(() => router.push("/companies"));
  }, [router]);

  const query = searchParams.get("query") ?? "";
  const categories = searchParams.getAll("category");
  const hasFilters = query !== "" || categories.length > 0;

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
          Search
        </Label>
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            placeholder="Company name"
            className="h-9 pl-8 text-sm"
            defaultValue={query}
            onKeyDown={(e) => {
              if (e.key === "Enter") setQuery(e.currentTarget.value || null);
            }}
            onBlur={(e) => setQuery(e.currentTarget.value || null)}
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
```

- [ ] **Step 2: Commit**

```bash
cd /Users/anastasia/robotics-jobs && git add src/components/companies/CompanyFilters.tsx && git commit -m "feat: add CompanyFilters sidebar client component"
```

---

## Task 4: Create `/companies` page and loading skeleton

**Files:**
- Create: `src/app/companies/page.tsx`
- Create: `src/app/companies/loading.tsx`

- [ ] **Step 1: Create `page.tsx`**

```tsx
import type { Metadata } from "next";
import { getCompanies, getCompanyJobCounts } from "@/lib/queries/companies";
import CompanyCard from "@/components/companies/CompanyCard";
import CompanyFilters from "@/components/companies/CompanyFilters";
import type { CompanyCategory } from "@/lib/types";

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export const metadata: Metadata = {
  title: "Robotics Companies — Browse top employers",
  description:
    "Browse leading robotics companies hiring now. Filter by autonomous vehicles, humanoid robots, industrial automation, and more.",
};

export default async function CompaniesPage({ searchParams }: PageProps) {
  const params = await searchParams;

  const query = params.query as string | undefined;
  const categoryParam = params.category;
  const categories = (
    Array.isArray(categoryParam)
      ? categoryParam
      : categoryParam
      ? [categoryParam]
      : []
  ) as CompanyCategory[];

  const companies = await getCompanies({ query, categories });
  const jobCounts = await getCompanyJobCounts(companies.map((c) => c.id));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="text-xl font-semibold">
          {companies.length} {companies.length === 1 ? "company" : "companies"}
        </h1>
      </div>

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <aside className="w-full lg:sticky lg:top-24 lg:w-64 lg:shrink-0">
          <CompanyFilters />
        </aside>

        <main className="min-w-0 flex-1">
          {companies.length === 0 ? (
            <div className="flex flex-col items-center gap-4 py-24 text-center">
              <span className="text-5xl">🏭</span>
              <h2 className="text-xl font-semibold">No companies found</h2>
              <p className="max-w-xs text-sm text-muted-foreground">
                Try removing some filters or search for a different name.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {companies.map((company) => (
                <CompanyCard
                  key={company.id}
                  company={company}
                  jobCount={jobCounts[company.id] ?? 0}
                />
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create `loading.tsx`**

```tsx
import { Skeleton } from "@/components/ui/skeleton";

function CompanyCardSkeleton() {
  return (
    <div className="space-y-4 rounded-lg border border-border p-5">
      <div className="flex items-start gap-3">
        <Skeleton className="h-12 w-12 shrink-0 rounded-lg" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      </div>
      <div className="flex items-center justify-between">
        <div className="flex gap-1.5">
          <Skeleton className="h-5 w-24 rounded-full" />
          <Skeleton className="h-5 w-20 rounded-full" />
        </div>
        <Skeleton className="h-4 w-16" />
      </div>
    </div>
  );
}

export default function CompaniesLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <Skeleton className="h-7 w-32" />
      </div>
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <aside className="hidden w-64 shrink-0 lg:block">
          <Skeleton className="h-[480px] w-full rounded-lg" />
        </aside>
        <main className="flex-1">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <CompanyCardSkeleton key={i} />
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Start dev server and verify `/companies` renders**

```bash
cd /Users/anastasia/robotics-jobs && npm run dev
```

Open `http://localhost:3000/companies`. Check:
- 8 company cards appear in a responsive grid
- Featured companies have the "Featured" badge
- Open roles count appears on each card
- Search input filters on blur / Enter
- Category checkboxes filter by category
- "Clear all" appears when filters are active
- Empty state shows with factory emoji when no results

- [ ] **Step 4: Commit**

```bash
cd /Users/anastasia/robotics-jobs && git add src/app/companies/page.tsx src/app/companies/loading.tsx && git commit -m "feat: add /companies listing page with sidebar filters and skeleton loading"
```

---

## Task 5: Create `CompanyJobFilters` client component

**Files:**
- Create: `src/components/companies/CompanyJobFilters.tsx`

- [ ] **Step 1: Create the file**

```tsx
"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { MapPin, ExternalLink, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { EXPERIENCE_LEVELS, EMPLOYMENT_TYPES } from "@/lib/types";
import type { Job } from "@/lib/db/schema";

type Props = {
  jobs: Job[];
};

export default function CompanyJobFilters({ jobs }: Props) {
  const [experiences, setExperiences] = useState<string[]>([]);
  const [types, setTypes] = useState<string[]>([]);

  const toggle = (arr: string[], value: string, set: (v: string[]) => void) =>
    set(arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value]);

  const filtered = useMemo(
    () =>
      jobs.filter((job) => {
        if (experiences.length > 0 && !experiences.includes(job.experienceLevel ?? ""))
          return false;
        if (types.length > 0 && !types.includes(job.employmentType ?? "")) return false;
        return true;
      }),
    [jobs, experiences, types]
  );

  const hasFilters = experiences.length > 0 || types.length > 0;

  if (jobs.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        No open positions right now.
      </p>
    );
  }

  return (
    <div>
      {/* Filter chips */}
      <div className="mb-4 flex flex-wrap gap-2">
        {EXPERIENCE_LEVELS.map(({ value, label }) => (
          <button
            key={value}
            onClick={() => toggle(experiences, value, setExperiences)}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              experiences.includes(value)
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-background text-foreground hover:bg-muted"
            )}
          >
            {label}
          </button>
        ))}
        {EMPLOYMENT_TYPES.map(({ value, label }) => (
          <button
            key={value}
            onClick={() => toggle(types, value, setTypes)}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              types.includes(value)
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-background text-foreground hover:bg-muted"
            )}
          >
            {label}
          </button>
        ))}
        {hasFilters && (
          <button
            onClick={() => {
              setExperiences([]);
              setTypes([]);
            }}
            className="flex items-center gap-1 rounded-full border border-border px-3 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            <X className="h-3 w-3" />
            Clear
          </button>
        )}
      </div>

      {/* Job rows */}
      {filtered.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          No jobs match the selected filters.
        </p>
      ) : (
        <div className="space-y-2">
          {filtered.map((job) => (
            <div
              key={job.id}
              className="flex items-center justify-between gap-4 rounded-lg border border-border p-4 transition-colors hover:bg-muted/50"
            >
              <div className="min-w-0 flex-1">
                <Link
                  href={`/jobs/${job.slug}`}
                  className="font-medium text-foreground hover:text-primary"
                >
                  {job.title}
                </Link>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  {job.location && (
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <MapPin className="h-3 w-3" />
                      {job.location}
                    </span>
                  )}
                  {job.isRemote && (
                    <Badge variant="secondary" className="text-xs">
                      Remote
                    </Badge>
                  )}
                  {job.employmentType && (
                    <Badge variant="outline" className="text-xs capitalize">
                      {job.employmentType.replace("-", " ")}
                    </Badge>
                  )}
                  {job.experienceLevel && (
                    <Badge variant="outline" className="text-xs capitalize">
                      {job.experienceLevel}
                    </Badge>
                  )}
                  {(job.salaryMin || job.salaryMax) && (
                    <span className="text-xs font-medium text-foreground">
                      {job.salaryMin ? `$${Math.round(job.salaryMin / 1000)}k` : ""}
                      {job.salaryMin && job.salaryMax ? "–" : ""}
                      {job.salaryMax ? `$${Math.round(job.salaryMax / 1000)}k` : ""}
                    </span>
                  )}
                </div>
              </div>
              <a
                href={job.applyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
              >
                Apply
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
cd /Users/anastasia/robotics-jobs && git add src/components/companies/CompanyJobFilters.tsx && git commit -m "feat: add CompanyJobFilters client component with experience/type chips"
```

---

## Task 6: Create `/companies/[slug]` detail page

**Files:**
- Create: `src/app/companies/[slug]/page.tsx`

- [ ] **Step 1: Create the file**

```tsx
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  MapPin,
  Users,
  Calendar,
  Building2,
  Bell,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import { db } from "@/lib/db";
import { companies } from "@/lib/db/schema";
import { getCompanyBySlug } from "@/lib/queries/companies";
import { getJobsByCompany } from "@/lib/queries/jobs";
import { Badge } from "@/components/ui/badge";
import CompanyJobFilters from "@/components/companies/CompanyJobFilters";
import { COMPANY_CATEGORIES } from "@/lib/types";

export const revalidate = 3600;

export async function generateStaticParams() {
  const slugs = await db.select({ slug: companies.slug }).from(companies);
  return slugs.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const company = await getCompanyBySlug(slug);
  if (!company) return { title: "Company Not Found" };
  return {
    title: `${company.name} — Robotics Jobs`,
    description:
      company.description?.slice(0, 160) ??
      `Browse open robotics jobs at ${company.name}.`,
  };
}

const CATEGORY_LABEL = COMPANY_CATEGORIES.reduce<Record<string, string>>(
  (acc, c) => ({ ...acc, [c.value]: c.label }),
  {}
);

export default async function CompanyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const company = await getCompanyBySlug(slug);
  if (!company) notFound();

  const jobRows = await getJobsByCompany(company.id);
  const companyJobs = jobRows.map((r) => r.job);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Back */}
      <Link
        href="/companies"
        className="mb-8 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ChevronLeft className="h-4 w-4" />
        All companies
      </Link>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* ── Main column ──────────────────────────────── */}
        <div className="space-y-5 lg:col-span-8">
          {/* Header card */}
          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <div className="h-1 bg-emerald-500" />
            <div className="p-6 sm:p-8">
              <div className="flex items-start gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted">
                  {company.logoUrl ? (
                    <Image
                      src={company.logoUrl}
                      alt={company.name}
                      width={64}
                      height={64}
                      className="object-contain"
                    />
                  ) : (
                    <span className="text-2xl font-bold text-muted-foreground">
                      {company.name[0]}
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                    {company.name}
                  </h1>
                  {company.website && (
                    <a
                      href={company.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-flex items-center gap-1 text-sm text-emerald-600 hover:text-emerald-700"
                    >
                      {company.website.replace(/^https?:\/\//, "")}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>

              {/* Meta pills */}
              <div className="mt-5 flex flex-wrap gap-2">
                {company.headquarters && (
                  <MetaPill icon={<MapPin className="h-3.5 w-3.5" />}>
                    {company.headquarters}
                  </MetaPill>
                )}
                {company.foundedYear && (
                  <MetaPill icon={<Calendar className="h-3.5 w-3.5" />}>
                    Founded {company.foundedYear}
                  </MetaPill>
                )}
                {company.sizeRange && (
                  <MetaPill icon={<Users className="h-3.5 w-3.5" />}>
                    {company.sizeRange} employees
                  </MetaPill>
                )}
              </div>

              {/* Category badges */}
              {(company.categories?.length ?? 0) > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {company.categories!.map((cat) => (
                    <Badge key={cat} variant="secondary">
                      {CATEGORY_LABEL[cat] ?? cat}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Description */}
          {company.description && (
            <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
              <h2 className="mb-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                About
              </h2>
              <p className="text-sm leading-7 text-foreground">{company.description}</p>
            </div>
          )}

          {/* Open positions */}
          <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
            <h2 className="mb-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              Open positions · {companyJobs.length}
            </h2>
            <CompanyJobFilters jobs={companyJobs} />
          </div>
        </div>

        {/* ── Sidebar ──────────────────────────────────── */}
        <div className="lg:col-span-4">
          <div className="sticky top-24 space-y-5">
            {/* Company details card */}
            <div className="rounded-2xl border border-border bg-card p-5">
              <h3 className="mb-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                Company details
              </h3>
              <div className="space-y-2.5 text-sm">
                {company.headquarters && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Building2 className="h-4 w-4 shrink-0" />
                    {company.headquarters}
                  </div>
                )}
                {company.foundedYear && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Calendar className="h-4 w-4 shrink-0" />
                    Founded {company.foundedYear}
                  </div>
                )}
                {company.sizeRange && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Users className="h-4 w-4 shrink-0" />
                    {company.sizeRange} employees
                  </div>
                )}
              </div>
              {company.website && (
                <a
                  href={company.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 flex items-center justify-between rounded-lg border border-border px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                  Visit website
                  <ExternalLink className="h-4 w-4 text-muted-foreground" />
                </a>
              )}
            </div>

            {/* Back to companies */}
            <Link
              href="/companies"
              className="flex items-center justify-between rounded-2xl border border-border bg-card px-5 py-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
            >
              Browse all companies
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </Link>

            {/* Alerts CTA */}
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
              <Bell className="mb-2 h-5 w-5 text-emerald-600" />
              <h3 className="text-sm font-semibold text-emerald-900">Get job alerts</h3>
              <p className="mt-1 text-xs leading-5 text-emerald-700">
                Be first to hear about new roles at {company.name}.
              </p>
              <Link
                href="/alerts"
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
              >
                Set up alert
                <Bell className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MetaPill({
  icon,
  children,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-3 py-1.5 text-xs font-medium text-foreground">
      {icon}
      {children}
    </span>
  );
}
```

- [ ] **Step 2: Verify `/companies/[slug]` renders**

With the dev server running, open e.g. `http://localhost:3000/companies/boston-dynamics`. Check:
- Emerald accent strip on header card
- Logo / letter avatar, company name, website link
- Meta pills: HQ, founded year, size range
- Category badges
- Description block renders
- "Open positions · N" section with filter chips
- Experience and type chips filter the job list in memory (no page reload)
- "Clear" button appears when chips are active
- Empty state when filters produce no results
- Sidebar: company details, "Browse all companies" link, alerts CTA
- `notFound()` if slug doesn't exist (test with `/companies/fake-company`)

- [ ] **Step 3: Commit**

```bash
cd /Users/anastasia/robotics-jobs && git add src/app/companies/[slug]/page.tsx && git commit -m "feat: add /companies/[slug] detail page with ISR and client-side job filtering"
```

---

## Task 7: Final wiring check

- [ ] **Step 1: Verify the Navbar links to `/companies`**

Check `src/components/layout/Navbar.tsx`. If `/companies` is not already a nav link, add it. The link should appear beside "Jobs" in the main nav. Open the file and add if missing:

```tsx
<Link href="/companies">Companies</Link>
```

(Match the exact className pattern of the existing Jobs link in that file.)

- [ ] **Step 2: Verify job detail → company page link works**

The job detail page at `/jobs/[slug]` already has `<Link href={`/companies/${company.slug}`}>` in the sidebar. Confirm clicking it lands on the company page correctly.

- [ ] **Step 3: Run lint and build**

```bash
cd /Users/anastasia/robotics-jobs && npm run lint && npm run build
```

Expected: 0 lint errors, build succeeds.

- [ ] **Step 4: Final commit if any fixes made**

```bash
cd /Users/anastasia/robotics-jobs && git add -p && git commit -m "fix: wiring and lint fixes for company pages"
```
