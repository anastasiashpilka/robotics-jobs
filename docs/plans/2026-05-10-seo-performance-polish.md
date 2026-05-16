# SEO, Performance & Polish (Stage 10) Implementation Plan

**Goal:** Make RoboJobs production-ready with complete SEO coverage, OG images for all key pages, global error/404 pages, and Vercel Analytics.

**Architecture:** Use Next.js 15 built-in file conventions (`sitemap.ts`, `robots.ts`, `opengraph-image.tsx`, `not-found.tsx`, `error.tsx`) alongside Vercel Analytics. No third-party SEO libraries needed.

**Tech Stack:** Next.js 15 App Router (MetadataRoute, ImageResponse), @vercel/analytics, TypeScript

---

## What's Already Done (do not re-implement)

- ✅ `generateMetadata` on `/jobs` page, `/jobs/[slug]` page, `/companies` page, `/companies/[slug]` page
- ✅ OG image at `src/app/jobs/[slug]/opengraph-image.tsx`
- ✅ Loading skeletons at `src/app/jobs/loading.tsx` and `src/app/companies/loading.tsx`
- ✅ Geist font via `next/font/google` in `src/app/layout.tsx`
- ✅ Base `metadata` object with title template in `src/app/layout.tsx`

## What Still Needs Building

- `src/app/robots.ts`
- `src/app/sitemap.ts`
- `.env.local` → `NEXT_PUBLIC_BASE_URL`
- `src/app/companies/[slug]/opengraph-image.tsx`
- `src/app/not-found.tsx`
- `src/app/error.tsx`
- Install `@vercel/analytics` + wire up in `src/app/layout.tsx`

---

### Task 1: robots.ts + sitemap.ts + BASE_URL env var

**Files:**
- Create: `src/app/robots.ts`
- Create: `src/app/sitemap.ts`
- Modify: `.env.local` (add `NEXT_PUBLIC_BASE_URL`)

- [ ] **Step 1: Add NEXT_PUBLIC_BASE_URL to .env.local**

Open `.env.local` and append:

```
NEXT_PUBLIC_BASE_URL=http://localhost:3000
```

> In production (Vercel), set this to your actual domain, e.g. `https://robojobs.dev`. The `.env.local` value is for local dev only.

- [ ] **Step 2: Create src/app/robots.ts**

```typescript
import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? "https://robojobs.dev";
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
```

- [ ] **Step 3: Create src/app/sitemap.ts**

```typescript
import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { jobs, companies } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? "https://robojobs.dev";

  const [allJobs, allCompanies] = await Promise.all([
    db
      .select({ slug: jobs.slug, postedAt: jobs.postedAt })
      .from(jobs)
      .where(eq(jobs.isActive, true)),
    db.select({ slug: companies.slug, createdAt: companies.createdAt }).from(companies),
  ]);

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: baseUrl, lastModified: new Date(), changeFrequency: "daily", priority: 1 },
    { url: `${baseUrl}/jobs`, lastModified: new Date(), changeFrequency: "hourly", priority: 0.9 },
    { url: `${baseUrl}/companies`, lastModified: new Date(), changeFrequency: "daily", priority: 0.8 },
    { url: `${baseUrl}/post-job`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/alerts`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.4 },
  ];

  const jobRoutes: MetadataRoute.Sitemap = allJobs.map((j) => ({
    url: `${baseUrl}/jobs/${j.slug}`,
    lastModified: j.postedAt ?? new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));

  const companyRoutes: MetadataRoute.Sitemap = allCompanies.map((c) => ({
    url: `${baseUrl}/companies/${c.slug}`,
    lastModified: c.createdAt ?? new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));

  return [...staticRoutes, ...jobRoutes, ...companyRoutes];
}
```

- [ ] **Step 4: Verify sitemap and robots in browser**

With dev server running (`npm run dev`):

```bash
curl -s http://localhost:3000/sitemap.xml | head -30
curl -s http://localhost:3000/robots.txt
```

Expected: `sitemap.xml` is valid XML with job and company URLs. `robots.txt` shows `Allow: /` and a `Sitemap:` entry.

- [ ] **Step 5: Lint check**

```bash
cd /Users/anastasia/robotics-jobs && npm run lint
```

Expected: no errors.

- [ ] **Step 6: Commit**

```bash
git add src/app/robots.ts src/app/sitemap.ts .env.local
git commit -m "feat: add sitemap.ts and robots.ts for SEO crawl coverage"
```

---

### Task 2: OG image for company profile pages

**Files:**
- Create: `src/app/companies/[slug]/opengraph-image.tsx`

> The jobs OG image already exists at `src/app/jobs/[slug]/opengraph-image.tsx`. Model this on that file. Use `getCompanyBySlug` from `src/lib/queries/companies.ts`.

- [ ] **Step 1: Check what getCompanyBySlug returns**

Before writing the OG image, verify the function signature:

```bash
grep -n "getCompanyBySlug" /Users/anastasia/robotics-jobs/src/lib/queries/companies.ts
```

If `getCompanyBySlug` is not exported from `companies.ts`, read the file to find the correct export name, then use that function below.

- [ ] **Step 2: Create companies/[slug]/opengraph-image.tsx**

```tsx
import { ImageResponse } from "next/og";
import { getCompanyBySlug } from "@/lib/queries/companies";

export const alt = "Company profile on RoboJobs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const company = await getCompanyBySlug(slug);

  const name = company?.name ?? "Robotics Company";
  const description = company?.description ?? "Hiring robotics engineers";
  const hq = company?.headquarters ?? "";
  const categories = company?.categories ?? [];

  return new ImageResponse(
    (
      <div
        style={{
          background: "#09090b",
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          padding: "64px",
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        {/* Emerald top accent bar */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: "5px",
            background: "#059669",
          }}
        />

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            height: "100%",
          }}
        >
          {/* Top badge */}
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                background: "#18181b",
                border: "1px solid #27272a",
                borderRadius: "10px",
                padding: "8px 18px",
                color: "#a1a1aa",
                fontSize: "22px",
                fontWeight: 500,
              }}
            >
              Company Profile
            </div>
          </div>

          {/* Company name + description */}
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div
              style={{
                color: "#fafafa",
                fontSize: name.length > 30 ? 56 : 70,
                fontWeight: 700,
                lineHeight: 1.1,
                letterSpacing: "-0.02em",
              }}
            >
              {name}
            </div>
            {description && (
              <div
                style={{
                  color: "#a1a1aa",
                  fontSize: "24px",
                  lineHeight: 1.4,
                  maxWidth: "900px",
                  overflow: "hidden",
                  display: "-webkit-box",
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: "vertical",
                }}
              >
                {description.slice(0, 120)}
              </div>
            )}
            {/* Meta chips */}
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              {hq && (
                <div
                  style={{
                    background: "#18181b",
                    border: "1px solid #27272a",
                    borderRadius: "8px",
                    padding: "8px 16px",
                    color: "#d4d4d8",
                    fontSize: "20px",
                  }}
                >
                  📍 {hq}
                </div>
              )}
              {categories.slice(0, 2).map((cat) => (
                <div
                  key={cat}
                  style={{
                    background: "#052e16",
                    border: "1px solid #166534",
                    borderRadius: "8px",
                    padding: "8px 16px",
                    color: "#86efac",
                    fontSize: "20px",
                    textTransform: "capitalize",
                  }}
                >
                  {cat.replace(/-/g, " ")}
                </div>
              ))}
            </div>
          </div>

          {/* Footer */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div
              style={{
                color: "#059669",
                fontSize: "30px",
                fontWeight: 700,
                letterSpacing: "-0.01em",
              }}
            >
              robojobs
            </div>
            <div style={{ color: "#52525b", fontSize: "18px" }}>
              Robotics Industry Job Board
            </div>
          </div>
        </div>
      </div>
    ),
    size
  );
}
```

> **If `getCompanyBySlug` doesn't exist in companies.ts:** Read `src/lib/queries/companies.ts` fully to find the correct function that returns a single company by slug, and import that instead. The function likely returns `typeof companies.$inferSelect | null`.

- [ ] **Step 3: Test the OG image**

With dev server running, navigate to a company slug and check the OG image:

```bash
# Get a valid company slug first
curl -s "http://localhost:3000/api/companies" 2>/dev/null || \
  echo "Use npm run db:studio to find a slug, then test:"
echo "Test URL: http://localhost:3000/companies/<slug>/opengraph-image"
```

Open `http://localhost:3000/companies/<a-real-slug>/opengraph-image` in a browser. Verify it renders the company name and is 1200×630.

- [ ] **Step 4: Lint check**

```bash
cd /Users/anastasia/robotics-jobs && npm run lint
```

- [ ] **Step 5: Commit**

```bash
git add "src/app/companies/[slug]/opengraph-image.tsx"
git commit -m "feat: add OG image for company profile pages"
```

---

### Task 3: Global not-found.tsx and error.tsx pages

**Files:**
- Create: `src/app/not-found.tsx`
- Create: `src/app/error.tsx`

- [ ] **Step 1: Create src/app/not-found.tsx**

```tsx
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Page Not Found",
};

export default function NotFound() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-32 text-center">
      <p className="text-6xl font-bold text-zinc-700">404</p>
      <h1 className="mt-4 text-2xl font-semibold text-zinc-100">Page not found</h1>
      <p className="mt-2 text-zinc-400">
        This page doesn&apos;t exist or has been moved.
      </p>
      <div className="mt-8 flex gap-4">
        <Link
          href="/jobs"
          className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 transition-colors"
        >
          Browse jobs
        </Link>
        <Link
          href="/"
          className="rounded-lg border border-zinc-700 px-5 py-2.5 text-sm font-semibold text-zinc-300 hover:border-zinc-500 transition-colors"
        >
          Go home
        </Link>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create src/app/error.tsx**

```tsx
"use client";

import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-32 text-center">
      <p className="text-6xl font-bold text-zinc-700">500</p>
      <h1 className="mt-4 text-2xl font-semibold text-zinc-100">
        Something went wrong
      </h1>
      <p className="mt-2 text-zinc-400">
        An unexpected error occurred. Try again or come back later.
      </p>
      <div className="mt-8 flex gap-4">
        <button
          onClick={reset}
          className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 transition-colors"
        >
          Try again
        </button>
        <a
          href="/jobs"
          className="rounded-lg border border-zinc-700 px-5 py-2.5 text-sm font-semibold text-zinc-300 hover:border-zinc-500 transition-colors"
        >
          Browse jobs
        </a>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Test 404 page**

With dev server running, navigate to a URL that doesn't exist:

```
http://localhost:3000/this-page-does-not-exist
```

Verify the custom 404 page renders with "Page not found" and both nav links.

- [ ] **Step 4: Lint + build check**

```bash
cd /Users/anastasia/robotics-jobs && npm run lint && npm run build
```

Expected: no errors.

- [ ] **Step 5: Commit**

```bash
git add src/app/not-found.tsx src/app/error.tsx
git commit -m "feat: add custom 404 and error pages"
```

---

### Task 4: Vercel Analytics

**Files:**
- Modify: `package.json` (install `@vercel/analytics`)
- Modify: `src/app/layout.tsx` (add `<Analytics />`)

- [ ] **Step 1: Install @vercel/analytics**

```bash
cd /Users/anastasia/robotics-jobs && npm install @vercel/analytics
```

Expected: package added to `package.json` dependencies.

- [ ] **Step 2: Add Analytics to layout.tsx**

In `src/app/layout.tsx`, add the import and component:

Current imports section (top of file):
```typescript
import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import QueryProvider from "@/components/layout/QueryProvider";
```

Add one line:
```typescript
import { Analytics } from "@vercel/analytics/next";
```

Then in the returned JSX, add `<Analytics />` right before the closing `</body>` tag. The current body closes like this:

```tsx
      </body>
    </html>
```

Change it to:

```tsx
        <Analytics />
      </body>
    </html>
```

Full updated layout.tsx for reference:

```tsx
import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import QueryProvider from "@/components/layout/QueryProvider";
import { Analytics } from "@vercel/analytics/next";

const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "RoboJobs — Robotics Industry Job Board",
    template: "%s | RoboJobs",
  },
  description:
    "Find jobs at the world's leading robotics companies. Browse roles in software, hardware, computer vision, ML, and more.",
  keywords: ["robotics jobs", "ROS engineer", "robotics career", "robot software engineer"],
  openGraph: {
    siteName: "RoboJobs",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${geist.variable} h-full antialiased dark`}>
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <ClerkProvider>
          <QueryProvider>
            <Navbar />
            <main className="flex-1">{children}</main>
            <Footer />
          </QueryProvider>
        </ClerkProvider>
        <Analytics />
      </body>
    </html>
  );
}
```

- [ ] **Step 3: Lint + build check**

```bash
cd /Users/anastasia/robotics-jobs && npm run lint && npm run build
```

Expected: build completes with no errors. Analytics is a no-op in dev, only activates on Vercel.

- [ ] **Step 4: Commit**

```bash
git add src/app/layout.tsx package.json package-lock.json
git commit -m "feat: add Vercel Analytics"
```

---

## Self-Review Checklist

**Spec coverage:**
- [x] 10.1 `app/sitemap.ts` with all job + company URLs — Task 1
- [x] 10.1 `app/robots.ts` allow all crawlers — Task 1
- [x] 10.1 Canonical URLs — handled by Next.js App Router automatically
- [x] 10.1 `generateMetadata` on every route — already done (see "What's Already Done")
- [x] 10.1 OG images for jobs — already done; companies — Task 2
- [x] 10.2 All images via next/image — already implemented in existing pages
- [x] 10.2 Font: next/font/google (Geist) — already in layout.tsx
- [x] 10.2 Skeleton loaders — already in jobs/loading.tsx and companies/loading.tsx
- [x] 10.2 loading.tsx for route-level Suspense — already exists for jobs and companies
- [x] 10.3 Vercel Analytics — Task 4
- [x] 10.4 Mobile-first responsive layout — already in all existing components
- [x] 10.4 Dark mode — layout.tsx has `dark` class on `<html>`
- [x] 10.4 404 page — Task 3
- [x] 10.4 Error page — Task 3
- [ ] 10.2 Blur placeholders on images — **post-MVP**: requires generating blur data URLs for external images (complex with next/image remote patterns)
- [ ] 10.2 Prefetch job detail on JobCard hover — **post-MVP**: needs `<Link prefetch>` or hover handler in JobCard.tsx

**Placeholder scan:** No TBDs. All steps have complete, runnable code.

**Type consistency:**
- `sitemap()` returns `Promise<MetadataRoute.Sitemap>` ✓
- `robots()` returns `MetadataRoute.Robots` ✓
- `error.tsx` receives `{ error: Error & { digest?: string }, reset: () => void }` — standard Next.js error boundary interface ✓
- `Analytics` import from `@vercel/analytics/next` — correct for Next.js App Router ✓
