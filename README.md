# RoboJobs

**A niche job board for robotics engineers: it pulls tens of thousands of openings from company career pages and job APIs every day, and helps a candidate find, save, track and prepare for them.**

🔗 Live: **[roboticvacancie.vercel.app](https://roboticvacancie.vercel.app)**

![RoboJobs home page](docs/screenshots/home.png)

## Features

**For candidates**
- **Search and filters.** Keyword, location, remote, experience level, employment type, category and robotics tags (ROS2, SLAM, Computer Vision, …). All filters live in the URL, so every search is shareable.
- **Recommendations.** Jobs ranked by how many of their tags overlap the skills in the user's profile.
- **Saved jobs and application tracker.** Save a job, mark it applied, and move it through statuses; every change is kept as an event.
- **AI job prep (Gemini).** A cover letter and likely interview questions generated from the job description and the user's profile, with a "refine" step that rewrites the letter on instruction.
- **Email alerts.** Daily or weekly digests for a saved filter, with double opt-in.
- **Company pages.** A directory of companies with their open roles; users can follow a company.

**For employers and the admin**
- **Post a job** through a multi-step form. Submissions go to a review queue, and the employer gets an approval or rejection email.
- **Admin dashboard.** Moderation queue, sync history per source, and job and company management.

## How the data gets in

```
Vercel Cron, 06:00 daily ──► /api/sync (protected by CRON_SECRET)
   ├─ Greenhouse ┐
   ├─ Lever      ├─ public ATS APIs of robotics companies (in parallel)
   ├─ Ashby      ┘
   ├─ JSearch    ┐ keyword search across the wider market
   └─ Adzuna     ┘ (9 countries × 3 queries)
        │
        ▼
 normalise ─► infer experience level, tags, categories ─► upsert on (source, externalId)
        │
        ▼
 Neon Postgres ─► sync_logs row with counts and errors
```

Alerts go out from two more cron jobs: daily at 08:00 and weekly on Mondays.

## Tech stack

| Layer | Tools |
|---|---|
| Framework | Next.js 16 (App Router, Server Components, Server Actions), React 19, TypeScript |
| UI | Tailwind CSS v4, shadcn/ui, Framer Motion |
| Database | Neon (serverless Postgres), Drizzle ORM |
| Auth | Auth.js v5: Google OAuth and email + password (bcrypt), Drizzle adapter |
| Data fetching | TanStack Query v5, Zustand for UI state |
| AI | Google Gemini with a model fallback chain |
| Email | React Email templates, sent through Gmail SMTP or Resend |
| Hosting | Vercel (+ Vercel Cron, Analytics) |
| Tests | Vitest |

## Engineering decisions worth noting

- **Idempotent sync.** Every external job is keyed by `(source, externalId)` and upserted, so a re-run or an overlapping source never creates duplicates.
- **Postgres arrays for tags.** Tags and categories are `text[]` columns filtered with the `&&` overlap operator; recommendations score jobs by tag overlap in SQL.
- **Server-first rendering.** Pages fetch through query functions in `src/lib/queries/`; the home page uses ISR (`revalidate = 3600`). Only interactive pieces are client components.
- **Free-tier resilience.** The Gemini helper walks a list of models and falls through on quota or availability errors.
- **Protected cron endpoints.** Sync and alert routes accept only requests carrying `CRON_SECRET`.

## Project structure

```
src/
  app/            routes: jobs, companies, saved, dashboard, profile, alerts,
                  post-job, employer, admin; API routes for sync, alerts, AI prep
  components/     jobs, companies, alerts, profile, layout, shadcn ui
  lib/
    db/           Drizzle schema (13 tables), client, seed
    queries/      all database reads and writes
    scrapers/     Greenhouse, Lever, Ashby, JSearch, Adzuna + shared inference
    email/        React Email templates and the mail sender
scripts/          one-off data maintenance scripts
docs/specs/       design specs written before each feature
docs/plans/       step-by-step implementation plans
```

## Run locally

```bash
npm install
cp .env.example .env.local   # fill in the values
npm run db:push              # create the tables in your Neon database
npm run db:seed              # optional: sample companies and jobs
npm run dev                  # http://localhost:3000
npm test                     # Vitest
```
