# Homepage (/) Design — RoboJobs

**Date:** 2026-05-10  
**Status:** Approved  
**Goal:** Landing page that converts visitors into job seekers.

---

## Architecture

`src/app/page.tsx` is a thin Server Component assembler with `export const revalidate = 3600` (1-hour ISR cache). It imports 6 section components from `src/components/home/` and renders them top-to-bottom. No data is fetched in page.tsx directly — each section fetches its own data.

The only client island is `HeroSearchBar` (inside HeroSection), which handles form input and navigation.

**Render order:**
1. HeroSection
2. StatsBar
3. CategoryGrid
4. FeaturedJobs
5. FeaturedCompanies
6. AlertCTA

---

## Components

All new components live in `src/components/home/`.

### HeroSection (server)
- Headline: "Find your next robotics job"
- Subline: "X open positions at leading robotics companies" — X is live job count from `getJobStats()`
- Contains `HeroSearchBar` client sub-component:
  - Two inputs: query (text) + location (text, optional)
  - Submit navigates to `/jobs?query=X&location=Y` via `router.push()`
  - 4 popular chip buttons that prefill and submit the search:
    - "ROS2 Engineer" → `/jobs?query=ROS2+Engineer`
    - "Computer Vision" → `/jobs?tags=Computer+Vision`
    - "Remote" → `/jobs?remote=true`
    - "Hardware" → `/jobs?category=hardware`

### StatsBar (server)
- Single horizontal bar: "X open jobs · Y companies · Z added this week"
- Data: `getJobStats()` (total, addedThisWeek) + `getCompanyStats()` (total companies)
- Numbers formatted with `toLocaleString()`

### CategoryGrid (server)
- 8-card grid: 4 columns desktop / 2 columns mobile
- Each card: Lucide icon + label + "N jobs" count
- Cards are `<Link>` wrappers (no JS required)
- Counts from new query `getHomepageCategoryCounts()`

| Label | Icon | Link |
|---|---|---|
| Software Engineering | `Code2` | `/jobs?category=software` |
| Hardware / Mechanical | `Settings` | `/jobs?category=hardware` |
| Computer Vision | `Eye` | `/jobs?tags=Computer+Vision` |
| Machine Learning / AI | `Brain` | `/jobs?tags=Machine+Learning` |
| Research | `FlaskConical` | `/jobs?category=research` |
| Embedded Systems | `Cpu` | `/jobs?tags=Embedded+Systems` |
| Operations | `Building2` | `/jobs?category=operations` |
| Internships | `GraduationCap` | `/jobs?employmentType=internship` |

### FeaturedJobs (server)
- Section header + "View all jobs →" link to `/jobs`
- 3-column grid on desktop / horizontal scroll on mobile
- Renders 6 existing `JobCard` components
- Data: `getFeaturedJobs(6)` (already exists)

### FeaturedCompanies (server)
- Section header + "View all companies →" link to `/companies`
- 4-column logo grid on desktop / 2-column on mobile
- Each cell: company logo (letter fallback matching JobCard style) + company name
- Each cell is a `<Link href="/companies/[slug]">`
- Data: `getFeaturedCompanies()` (already exists, returns up to 8)

### AlertCTA (server)
- Full-width section: headline + subline + email input
- Contains `AlertInput` client sub-component
- On submit: navigates to `/alerts?email=X` (actual subscription happens on the alerts page, no new API call)

---

## New Query

**`getHomepageCategoryCounts()`** in `src/lib/queries/jobs.ts`

Runs 8 parallel count queries, one per category card, using the same filter logic as `getJobs()`. Returns `Record<string, number>` keyed by category label slug.

```
software    → count where categories @> ARRAY['software']
hardware    → count where categories @> ARRAY['hardware']
vision      → count where tags @> ARRAY['Computer Vision']
ml          → count where tags @> ARRAY['Machine Learning']
research    → count where categories @> ARRAY['research']
embedded    → count where tags @> ARRAY['Embedded Systems']
operations  → count where categories @> ARRAY['operations']
internships → count where employmentType = 'internship'
```

All counts are wrapped in `Promise.all()` for a single round-trip latency.

---

## Styling Notes

- Follows existing Tailwind + shadcn/ui patterns in the codebase
- Uses CSS variable colors (`bg-primary`, `text-muted-foreground`, etc.) for dark mode compatibility
- Featured job cards reuse the existing `JobCard` component unchanged
- Category card hover state: `hover:border-primary/40 hover:bg-primary/[0.02]` (matches JobCard featured style)
- StatsBar uses `text-muted-foreground` with bold numbers

---

## Files Created/Modified

**New:**
- `src/app/page.tsx` (replace Next.js placeholder)
- `src/components/home/HeroSection.tsx`
- `src/components/home/HeroSearchBar.tsx` (client)
- `src/components/home/StatsBar.tsx`
- `src/components/home/CategoryGrid.tsx`
- `src/components/home/FeaturedJobs.tsx`
- `src/components/home/FeaturedCompanies.tsx`
- `src/components/home/AlertCTA.tsx`
- `src/components/home/AlertInput.tsx` (client)

**Modified:**
- `src/lib/queries/jobs.ts` — add `getHomepageCategoryCounts()`
