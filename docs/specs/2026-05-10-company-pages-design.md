# Company Pages Design — Stage 6

**Date:** 2026-05-10
**Scope:** `/companies` directory listing + `/companies/[slug]` profile page

---

## Architecture

### New files

```
src/
├── app/
│   └── companies/
│       ├── page.tsx                   # /companies — SSR, URL-driven filters
│       ├── loading.tsx                # skeleton grid (2–3 col)
│       └── [slug]/
│           └── page.tsx               # /companies/[slug] — ISR + client-side job filters
├── components/
│   └── companies/
│       ├── CompanyCard.tsx            # logo, name, HQ, job count, category badges
│       ├── CompanyFilters.tsx         # "use client" sidebar: search + 8 category checkboxes
│       └── CompanyJobFilters.tsx      # "use client" chips: filter company jobs in memory
```

### Modified files

- `src/lib/queries/companies.ts` — add `getCompanyJobCounts(companyIds: string[])` returning `Record<string, number>` (batch query, avoids N+1 on grid)

### Data flow

| Page | Fetch | Rendering |
|---|---|---|
| `/companies` | `getCompanies(filters)` + `getCompanyJobCounts(ids)` | SSR (searchParams drives filters) |
| `/companies/[slug]` | `getCompanyBySlug(slug)` + `getJobs({ companySlug })` | ISR (`revalidate = 3600`, `generateStaticParams`) |

---

## 6.1 — `/companies` page

### Layout
Matches jobs page structure: `max-w-7xl` container, sticky `w-64` sidebar on desktop, responsive grid on the right.

### Sidebar — `CompanyFilters` (client component)
- URL-driven using `useSearchParams` + `useRouter`, same `push()` / `toggleArray()` pattern as `JobFilters`
- **Search input**: `?query=` param, ilike on company name
- **Category checkboxes**: all 8 from `COMPANY_CATEGORIES` (`?category=` multi-value)
- **"Clear all"** button appears when any filter is active

### Company grid
- Responsive: 1 col → 2 col (md) → 3 col (xl)
- Ordered by `isFeatured DESC, name ASC` (handled by `getCompanies`)
- Featured companies get a "Featured" badge on their card

### `CompanyCard`
Follows `JobCard` visual language (Card, border, hover shadow, emerald accents):
- 48×48 logo with letter fallback
- Company name (bold), HQ with `MapPin` icon (muted text)
- Open jobs count as a link to `/companies/[slug]` — e.g. "5 open roles"
- Up to 3 category badges; `+N more` overflow label
- Featured badge (top-right corner, small)

### Page header
`N companies` count line (updates when filtered). No sort control needed.

### `loading.tsx`
Skeleton grid matching 2–3 col layout, consistent with `jobs/loading.tsx` skeleton style.

---

## 6.2 — `/companies/[slug]` page

### Static generation
```ts
export const revalidate = 3600
export async function generateStaticParams() { /* all company slugs */ }
```

### Header card
Full-width card with emerald accent strip (matches job detail hero):
- 64×64 logo + company name (h1) + website link (`ExternalLink` icon)
- Meta pills row: Founded year · Size range · HQ — using same `MetaPill` pattern as job detail
- Category badges below pills

### Body layout
Same 12-col grid as job detail: `lg:col-span-8` main + `lg:col-span-4` sidebar.

#### Main column
1. **Description card** — prose HTML rendering (same styles as job detail description block)
2. **"Open positions" section**
   - Heading: "N open positions at [Company]"
   - `CompanyJobFilters` (client component, receives all company jobs as props)
   - Filtered job list below

#### `CompanyJobFilters` (client component)
- Receives all company jobs as props (pre-loaded at ISR build time)
- `useState` for `experienceLevel[]` and `employmentType[]` filters
- Filter chips: experience levels (intern → staff) + employment types
- Derived filtered list rendered as lightweight job rows (not full `JobCard`):
  - Title (link to `/jobs/[slug]`), location/remote badge, salary range, "Apply" button
- "Clear filters" link when any filter is active
- Empty state when no jobs match

#### Sidebar (sticky, `top-24`)
- **Company stats card**: founded year, size, HQ, website button
- **"All companies"** link back to `/companies`
- **Job alerts CTA** — same emerald card as job detail sidebar

---

## Key constraints

- `getCompanyJobCounts` must be a single aggregated query (GROUP BY company_id), not N individual `getCompanyJobCount` calls
- `CompanyFilters` and `CompanyJobFilters` are `"use client"` — pages themselves are server components
- No pagination on the company detail job list (each company has ≤15 jobs in seed data; client-side filtering is sufficient)
- `notFound()` if slug doesn't match any company
- Images via `next/image` with `unoptimized` fallback if `logoUrl` is null (letter avatar)
