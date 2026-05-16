# Auth Protection Design

**Date:** 2026-05-10  
**Project:** RoboJobs (Next.js 15 + Clerk)

## Problem

The app has no `middleware.ts` and no dedicated sign-in/sign-up pages. This means:
- `/admin` and `/post-job` are publicly accessible without authentication.
- Clerk's redirect flow has no landing page, so sign-in/sign-up do not work correctly end-to-end.

## Approach

Clerk Middleware (`clerkMiddleware` + `createRouteMatcher`) declared at the root, plus dedicated sign-in and sign-up pages, plus a server-side email guard on the admin page.

## Components

### 1. `src/middleware.ts`

- Use `clerkMiddleware` from `@clerk/nextjs/server`.
- Use `createRouteMatcher` to declare protected routes: `/admin(.*)` and `/post-job(.*)`.
- If an unauthenticated user hits a protected route, call `auth.protect()` which redirects to `/sign-in`.
- All other routes remain public (jobs, companies, alerts, API endpoints).

### 2. Sign-in page — `src/app/sign-in/[[...sign-in]]/page.tsx`

- Renders Clerk's `<SignIn />` component centered on the page.
- Required for `NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in` to resolve correctly.

### 3. Sign-up page — `src/app/sign-up/[[...sign-up]]/page.tsx`

- Renders Clerk's `<SignUp />` component centered on the page.
- Required for `NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up` to resolve correctly.

### 4. Admin page — server-side email guard

- Convert `src/app/admin/page.tsx` to a Server Component wrapper that calls `currentUser()` from `@clerk/nextjs/server`.
- If the signed-in user's primary email is not `archiolidius@gmail.com`, render a 403 "Not authorized" message.
- The interactive sync UI becomes a `"use client"` child component (`AdminClient`), keeping the auth check on the server.

## Route Protection Summary

| Route | Auth required | Extra check |
|---|---|---|
| `/admin` | Yes (middleware) | Email = archiolidius@gmail.com |
| `/post-job` | Yes (middleware) | None |
| `/alerts` | No | None |
| `/jobs`, `/companies`, `/` | No | None |
| `/api/*` | No (existing CRON_SECRET guards sync) | None |

## Files Changed

| File | Action |
|---|---|
| `src/middleware.ts` | Create |
| `src/app/sign-in/[[...sign-in]]/page.tsx` | Create |
| `src/app/sign-up/[[...sign-up]]/page.tsx` | Create |
| `src/app/admin/page.tsx` | Modify (add server-side email guard, extract client component) |

## Out of Scope

- Clerk organization roles / org-based admin access.
- Protecting API routes beyond the existing `CRON_SECRET` check on `/api/sync`.
- Any UI changes to the Navbar (Clerk components already handle signed-in/out state correctly).
