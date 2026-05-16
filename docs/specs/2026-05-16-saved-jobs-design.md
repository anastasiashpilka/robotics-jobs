# Saved Jobs (Favorites) — Design Spec
**Date:** 2026-05-16  
**Status:** Approved

## Overview

Add a bookmark/save feature so authenticated users can save job listings and review them later on a dedicated `/saved` page. Guests see a tooltip prompting sign-in when they try to save. State is server-persisted (no localStorage fallback).

## Approach

Server Actions + `useOptimistic` (Next.js 15 idiomatic). The jobs page Server Component fetches saved IDs at render time — no client-side fetch, no loading flash. Mutations call a Server Action directly, which writes to the DB and revalidates affected paths.

## Data Layer

### New table: `saved_jobs`

```ts
// src/lib/db/schema.ts addition
export const savedJobs = pgTable(
  "saved_jobs",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    jobId: uuid("job_id")
      .notNull()
      .references(() => jobs.id, { onDelete: "cascade" }),
    savedAt: timestamp("saved_at").defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.jobId] })]
);
```

Composite PK on `(userId, jobId)` — naturally prevents duplicates. Both FKs cascade on delete.

### New file: `src/lib/queries/saved-jobs.ts`

- `getSavedJobIds(userId: string): Promise<string[]>` — returns array of `jobId` strings. Used by `/jobs` page to compute `isSaved` per card.
- `getSavedJobs(userId: string): Promise<JobWithCompany[]>` — returns full job rows with company, ordered by `savedAt DESC`. Used by `/saved` page. Imports `JobWithCompany` from `src/lib/queries/jobs.ts`.

### New file: `src/lib/actions/saved-jobs.ts`

- `toggleSaveJob(jobId: string): Promise<void>` — Server Action. Reads session via `auth()`, throws if unauthenticated. Checks if row exists: inserts if not, deletes if yes. Calls `revalidatePath("/jobs")` and `revalidatePath("/saved")` after mutation.

Schema push: `npm run db:push` (no migration files during development).

## UI Components

### `SaveButton` (`src/components/jobs/SaveButton.tsx`)

- `"use client"`
- Props: `jobId: string`, `initialSaved: boolean`, `isSignedIn: boolean`
- **Signed-in:** wraps `toggleSaveJob` in `useTransition`; uses `useOptimistic` for instant visual toggle. Icon: `Bookmark` (outline) → `BookmarkCheck` (filled, teal) from lucide-react.
- **Guest:** clicking the icon opens a small inline popover: "Sign in to save jobs" + a `/sign-in` link. No redirect. Popover closes on outside click.
- Renders as a ghost icon button (`size="icon"`, `variant="ghost"`), positioned in the top-right area of the card alongside the Apply button.

### `JobCard` updates (`src/components/jobs/JobCard.tsx`)

- Add props: `isSaved: boolean`, `isSignedIn: boolean`
- Render `<SaveButton jobId={job.id} initialSaved={isSaved} isSignedIn={isSignedIn} />` in the top-right of the card header row, to the left of the Apply button.
- Card remains a Server Component — `SaveButton` is a client leaf.

### `JobList` updates (`src/components/jobs/JobList.tsx`)

- Add props: `savedJobIds: string[]`, `isSignedIn: boolean`
- Builds a `Set<string>` from `savedJobIds` once, then passes `isSaved={savedSet.has(job.id)}` and `isSignedIn` to each `JobCard`.

## Pages

### `/jobs` page (`src/app/jobs/page.tsx`)

- Call `auth()` at the top of the Server Component.
- If session exists, call `getSavedJobIds(session.user.id)`; otherwise use `[]`.
- Pass `savedJobIds` and `isSignedIn={!!session}` to `<JobList>`.
- No change to layout, filters, or pagination.

### `/saved` page (`src/app/saved/page.tsx`) — new file

- Server Component. Calls `auth()`; redirects to `/sign-in?callbackUrl=/saved` if no session.
- Calls `getSavedJobs(userId)`.
- Renders a heading "Saved Jobs" with count.
- Uses existing `JobCard` components with `isSaved={true}` and `isSignedIn={true}`.
- **Empty state:** centered message — "No saved jobs yet" + "Browse open positions →" link to `/jobs`.
- No pagination (saved lists are small; add later if needed).

### Route protection (`src/auth.config.ts`)

Add `/saved` to the `isProtected` check in the `authorized` callback:

```ts
const isProtected =
  pathname.startsWith("/admin") ||
  pathname.startsWith("/post-job") ||
  pathname.startsWith("/saved");
```

## Navigation

### `UserMenu` (`src/components/layout/Navbar.tsx`)

- Add `<Link href="/saved">` as the first item in the desktop dropdown, above "Sign out".
- Icon: `Bookmark` from lucide-react.
- Label: "Saved Jobs".

### Mobile sheet menu

- Add "Saved Jobs" link to the signed-in block in the mobile `<Sheet>`, above "Sign out".

## Error Handling

- `toggleSaveJob` throws if called without a session — the client button is hidden/disabled for guests so this should not be reachable, but the guard is there.
- DB errors surface as unhandled Server Action errors; Next.js will show the nearest `error.tsx` boundary (already exists at `src/app/error.tsx`).

## Out of Scope

- Pagination on `/saved`
- Bulk remove / clear all saved
- "Applied" tracker / application history
- Saved jobs count badge in the navbar
- Email digest of saved jobs
