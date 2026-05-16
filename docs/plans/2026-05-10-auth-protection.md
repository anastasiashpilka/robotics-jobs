# Auth Protection Implementation Plan

**Goal:** Protect `/admin` and `/post-job` behind Clerk authentication, add working sign-in/sign-up pages, and add an email-based admin guard on the admin page.

**Architecture:** Clerk middleware at the root intercepts unauthenticated requests to protected routes and redirects to `/sign-in`. Dedicated sign-in and sign-up pages render Clerk's hosted UI components. The admin page adds a server-side email check as a second layer of protection.

**Tech Stack:** Next.js 15 App Router, `@clerk/nextjs` v7, TypeScript

---

## File Map

| File | Action |
|---|---|
| `src/middleware.ts` | Create — Clerk route protection |
| `src/app/sign-in/[[...sign-in]]/page.tsx` | Create — Clerk SignIn component page |
| `src/app/sign-up/[[...sign-up]]/page.tsx` | Create — Clerk SignUp component page |
| `src/app/admin/page.tsx` | Modify — add server-side email guard, extract `AdminClient` |

---

### Task 1: Clerk Middleware

**Files:**
- Create: `src/middleware.ts`

- [ ] **Step 1: Create middleware**

Create `src/middleware.ts` with this exact content:

```ts
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

const isProtected = createRouteMatcher(["/admin(.*)", "/post-job(.*)"]);

export default clerkMiddleware(async (auth, req) => {
  if (isProtected(req)) await auth.protect();
});

export const config = {
  matcher: ["/((?!_next|.*\\..*).*)"],
};
```

- [ ] **Step 2: Verify dev server starts without errors**

```bash
npm run dev
```

Expected: server starts at localhost:3000 with no TypeScript or Clerk errors in the console.

- [ ] **Step 3: Smoke-test unauthenticated access**

Open an incognito window and navigate to `http://localhost:3000/admin`. Expected: redirected to `/sign-in` (which will 404 for now — that's fine, the redirect itself proves middleware works).

Open `http://localhost:3000/post-job`. Expected: same redirect.

Open `http://localhost:3000/jobs`. Expected: page loads normally (public route).

- [ ] **Step 4: Commit**

```bash
git add src/middleware.ts
git commit -m "feat: add Clerk middleware protecting /admin and /post-job"
```

---

### Task 2: Sign-in Page

**Files:**
- Create: `src/app/sign-in/[[...sign-in]]/page.tsx`

- [ ] **Step 1: Create the directory and page**

Create `src/app/sign-in/[[...sign-in]]/page.tsx`:

```tsx
import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center py-12 px-4">
      <SignIn />
    </div>
  );
}
```

- [ ] **Step 2: Verify sign-in page renders**

Navigate to `http://localhost:3000/sign-in`. Expected: Clerk's sign-in UI renders centered on the page.

- [ ] **Step 3: Verify redirect flow**

Open incognito, navigate to `http://localhost:3000/admin`. Expected: redirected to `/sign-in` and the sign-in page renders correctly.

- [ ] **Step 4: Commit**

```bash
git add "src/app/sign-in/[[...sign-in]]/page.tsx"
git commit -m "feat: add Clerk sign-in page at /sign-in"
```

---

### Task 3: Sign-up Page

**Files:**
- Create: `src/app/sign-up/[[...sign-up]]/page.tsx`

- [ ] **Step 1: Create the directory and page**

Create `src/app/sign-up/[[...sign-up]]/page.tsx`:

```tsx
import { SignUp } from "@clerk/nextjs";

export default function SignUpPage() {
  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center py-12 px-4">
      <SignUp />
    </div>
  );
}
```

- [ ] **Step 2: Verify sign-up page renders**

Navigate to `http://localhost:3000/sign-up`. Expected: Clerk's sign-up UI renders centered on the page.

- [ ] **Step 3: Verify full auth flow**

1. Go to `/sign-up`, create a test account.
2. After sign-up, Clerk should redirect back to `/` (or wherever Clerk is configured to land).
3. The Navbar should now show the `UserButton` (avatar) instead of Sign In / Get Started.
4. Sign out via the avatar. Navbar should revert to Sign In / Get Started.
5. Sign back in via `/sign-in`. Should land back on the app with the avatar visible.

- [ ] **Step 4: Commit**

```bash
git add "src/app/sign-up/[[...sign-up]]/page.tsx"
git commit -m "feat: add Clerk sign-up page at /sign-up"
```

---

### Task 4: Admin Page — Email Guard

**Files:**
- Modify: `src/app/admin/page.tsx`

The current file is a single `"use client"` component. We need to split it: a Server Component wrapper that does the auth check, and a `"use client"` component (`AdminClient`) that contains the existing interactive UI.

- [ ] **Step 1: Rewrite `src/app/admin/page.tsx`**

Replace the entire file with:

```tsx
import { currentUser } from "@clerk/nextjs/server";

const ADMIN_EMAIL = "archiolidius@gmail.com";

export default async function AdminPage() {
  const user = await currentUser();
  const email = user?.emailAddresses[0]?.emailAddress;

  if (email !== ADMIN_EMAIL) {
    return (
      <main className="max-w-2xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold mb-2">Not authorized</h1>
        <p className="text-muted-foreground">This page is restricted to site administrators.</p>
      </main>
    );
  }

  return <AdminClient />;
}

// ─── Client component (interactive sync UI) ──────────────────────────────────

"use client";

import { useState } from "react";

function AdminClient() {
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [secret, setSecret] = useState("");

  async function runSync() {
    if (!secret.trim()) {
      setError("Enter your CRON_SECRET to authorize");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch(`/api/sync?secret=${encodeURIComponent(secret.trim())}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Sync failed");
      } else {
        setResult(data);
      }
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="max-w-2xl mx-auto px-4 py-16">
      <h1 className="text-2xl font-bold mb-2">Admin — Job Sync</h1>
      <p className="text-sm text-muted-foreground mb-8">
        Manually trigger a sync of all external job sources (Greenhouse, Lever,
        JSearch). Cron runs automatically every 4 hours in production.
      </p>

      <div className="flex gap-2 mb-4">
        <input
          type="password"
          placeholder="CRON_SECRET"
          value={secret}
          onChange={(e) => setSecret(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && runSync()}
          className="flex-1 rounded-lg border bg-background px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-ring"
        />
        <button
          onClick={runSync}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2 text-sm font-medium text-primary-foreground shadow-sm hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? (
            <>
              <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
              Syncing…
            </>
          ) : (
            "Run Sync"
          )}
        </button>
      </div>

      {error && (
        <div className="mt-4 rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {result && <SyncResult data={result} />}
    </main>
  );
}

function SyncResult({ data }: { data: Record<string, unknown> }) {
  const totals = data.totals as
    | { added: number; updated: number; deactivated: number }
    | undefined;

  return (
    <div className="mt-6 space-y-4">
      {totals && (
        <div className="grid grid-cols-4 gap-4">
          <StatCard label="Jobs Added" value={totals.added} color="teal" />
          <StatCard label="Jobs Updated" value={totals.updated} color="blue" />
          <StatCard label="Deactivated" value={totals.deactivated} color="orange" />
          <StatCard
            label="New Companies"
            value={(data.newCompanies as number) ?? 0}
            color="teal"
          />
        </div>
      )}

      <details className="rounded-lg border bg-muted/30 px-4 py-3">
        <summary className="cursor-pointer text-sm font-medium">
          Raw response ({(data.durationMs as number) ?? 0}ms)
        </summary>
        <pre className="mt-3 overflow-auto text-xs whitespace-pre-wrap break-all">
          {JSON.stringify(data, null, 2)}
        </pre>
      </details>
    </div>
  );
}

function StatCard({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: "teal" | "blue" | "orange";
}) {
  const colorClasses = {
    teal: "bg-teal-50 border-teal-200 text-teal-700",
    blue: "bg-blue-50 border-blue-200 text-blue-700",
    orange: "bg-orange-50 border-orange-200 text-orange-700",
  };
  return (
    <div className={`rounded-lg border px-4 py-3 text-center ${colorClasses[color]}`}>
      <div className="text-2xl font-bold">{value}</div>
      <div className="text-xs font-medium uppercase tracking-wide">{label}</div>
    </div>
  );
}
```

> **Note:** Next.js supports `"use client"` directives mid-file when the server component and client component are in the same file. However, if this causes a build error, split `AdminClient` and its helpers into a separate file `src/app/admin/AdminClient.tsx` and import it.

- [ ] **Step 2: Verify the build compiles**

```bash
npm run build
```

Expected: build completes with no errors. If you see "cannot use 'use client' in a server component file", move `AdminClient`, `SyncResult`, and `StatCard` to `src/app/admin/AdminClient.tsx` and update the import in `page.tsx` to `import AdminClient from "./AdminClient"`.

- [ ] **Step 3: Verify admin guard works**

1. Sign in as `archiolidius@gmail.com`. Navigate to `/admin`. Expected: sync UI renders normally.
2. Sign out. Navigate to `/admin`. Expected: redirected to `/sign-in` (middleware catches it before the page even runs).
3. Sign in as a *different* account (create a second test account). Navigate to `/admin`. Expected: "Not authorized" message renders.

- [ ] **Step 4: Commit**

```bash
git add src/app/admin/page.tsx
# If you split the file:
# git add src/app/admin/AdminClient.tsx
git commit -m "feat: add server-side admin email guard to /admin page"
```
