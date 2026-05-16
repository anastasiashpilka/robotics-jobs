# Stage 3 — Job Listing Page (/jobs) Implementation Plan

**Goal:** Build the core `/jobs` page with SSR-rendered job listings, URL-driven filters sidebar, sort dropdown, loading skeleton, and an empty state — backed by real seed data.

**Architecture:** The page is an async Server Component that reads `searchParams`, calls `getJobs()` server-side for the first paint, and passes hydrated data down. Filters live exclusively in the URL (`useSearchParams` + `useRouter`) so pages are shareable and bookmarkable. A `loading.tsx` provides the route-level skeleton. Zustand is not used for filter state.

**Tech Stack:** Next.js 15 App Router, Drizzle ORM 0.45 + Neon PostgreSQL (serverless), Base UI (Checkbox, Select), Tailwind CSS v4, date-fns, lucide-react, slugify.

---

## File Map

| File | Action | Responsibility |
|------|--------|---------------|
| `src/lib/queries/jobs.ts` | Create | `getJobs()`, `getJobBySlug()`, `parseJobFilters()` |
| `src/lib/db/seed.ts` | Create | 8 companies + 40 jobs seed data |
| `package.json` | Modify | Fix `db:seed` script to load `.env.local` |
| `src/components/jobs/JobCard.tsx` | Create | Single job card display |
| `src/components/jobs/SortSelect.tsx` | Create | Sort dropdown (client, updates URL) |
| `src/components/jobs/JobFilters.tsx` | Create | Filter sidebar (client, updates URL) |
| `src/components/jobs/JobList.tsx` | Create | Grid + empty state + pagination |
| `src/app/jobs/page.tsx` | Create | Server Component — fetches + composes |
| `src/app/jobs/loading.tsx` | Create | Route-level skeleton (8 ghost cards) |

---

### Task 1: Data layer

**Files:**
- Create: `src/lib/queries/jobs.ts`

- [ ] **Step 1: Create the query file**

```typescript
// src/lib/queries/jobs.ts
import { db } from "@/lib/db";
import { jobs, companies } from "@/lib/db/schema";
import {
  and,
  eq,
  ilike,
  inArray,
  gte,
  desc,
  sql,
  or,
} from "drizzle-orm";
import type { JobFilters, ExperienceLevel, EmploymentType, JobCategory } from "@/lib/types";

export const PAGE_SIZE = 20;

export type JobWithCompany = {
  job: typeof jobs.$inferSelect;
  company: typeof companies.$inferSelect | null;
};

export function parseJobFilters(
  params: Record<string, string | string[] | undefined>
): JobFilters {
  const toArray = (val: string | string[] | undefined): string[] => {
    if (!val) return [];
    return Array.isArray(val) ? val : [val];
  };
  return {
    query: params.query as string | undefined,
    location: params.location as string | undefined,
    remote: params.remote === "true" ? true : undefined,
    experienceLevel: toArray(params.experience) as ExperienceLevel[],
    employmentType: toArray(params.type) as EmploymentType[],
    categories: toArray(params.category) as JobCategory[],
    tags: toArray(params.tags),
    salaryMin: params.salaryMin ? parseInt(params.salaryMin as string, 10) : undefined,
    companySlug: params.company as string | undefined,
    page: params.page ? parseInt(params.page as string, 10) : 1,
  };
}

export async function getJobs(
  filters: JobFilters,
  sort: string = "recent"
): Promise<{ jobs: JobWithCompany[]; count: number; totalPages: number }> {
  const page = filters.page ?? 1;
  const conditions: ReturnType<typeof eq>[] = [eq(jobs.isActive, true)];

  if (filters.query) {
    const q = `%${filters.query}%`;
    const searchOr = or(ilike(jobs.title, q), ilike(jobs.description, q));
    if (searchOr) conditions.push(searchOr as ReturnType<typeof eq>);
  }
  if (filters.remote) conditions.push(eq(jobs.isRemote, true) as ReturnType<typeof eq>);
  if (filters.location) {
    conditions.push(ilike(jobs.location, `%${filters.location}%`) as ReturnType<typeof eq>);
  }
  if (filters.experienceLevel?.length) {
    conditions.push(inArray(jobs.experienceLevel, filters.experienceLevel) as ReturnType<typeof eq>);
  }
  if (filters.employmentType?.length) {
    conditions.push(inArray(jobs.employmentType, filters.employmentType) as ReturnType<typeof eq>);
  }
  if (filters.salaryMin) {
    conditions.push(gte(jobs.salaryMin, filters.salaryMin) as ReturnType<typeof eq>);
  }
  if (filters.companySlug) {
    conditions.push(eq(companies.slug, filters.companySlug) as ReturnType<typeof eq>);
  }
  if (filters.tags?.length) {
    conditions.push(
      sql`${jobs.tags} && array[${sql.join(
        filters.tags.map((t) => sql`${t}`),
        sql`, `
      )}]::text[]` as ReturnType<typeof eq>
    );
  }
  if (filters.categories?.length) {
    conditions.push(
      sql`${jobs.categories} && array[${sql.join(
        filters.categories.map((c) => sql`${c}`),
        sql`, `
      )}]::text[]` as ReturnType<typeof eq>
    );
  }

  const whereClause = and(...conditions);

  const orderClauses =
    sort === "salary"
      ? [desc(jobs.salaryMax)]
      : sort === "relevant"
      ? [desc(jobs.isFeatured), desc(jobs.postedAt)]
      : [desc(jobs.postedAt)];

  const [rows, countRows] = await Promise.all([
    db
      .select({ job: jobs, company: companies })
      .from(jobs)
      .leftJoin(companies, eq(jobs.companyId, companies.id))
      .where(whereClause)
      .orderBy(...orderClauses)
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db
      .select({ count: sql<number>`cast(count(*) as int)` })
      .from(jobs)
      .leftJoin(companies, eq(jobs.companyId, companies.id))
      .where(whereClause),
  ]);

  const count = countRows[0]?.count ?? 0;
  return {
    jobs: rows,
    count,
    totalPages: Math.ceil(count / PAGE_SIZE),
  };
}

export async function getJobBySlug(slug: string): Promise<JobWithCompany | null> {
  const rows = await db
    .select({ job: jobs, company: companies })
    .from(jobs)
    .leftJoin(companies, eq(jobs.companyId, companies.id))
    .where(eq(jobs.slug, slug))
    .limit(1);
  return rows[0] ?? null;
}
```

- [ ] **Step 2: Type-check**

```bash
cd /Users/anastasia/robotics-jobs && npx tsc --noEmit
```

Expected: no errors. If you see errors about `conditions` array types, change `conditions` to type `SQL[]` from drizzle-orm:

```typescript
import type { SQL } from "drizzle-orm";
// ...
const conditions: SQL[] = [eq(jobs.isActive, true)];
```

- [ ] **Step 3: Commit**

```bash
git add src/lib/queries/jobs.ts
git commit -m "feat: add getJobs, getJobBySlug, parseJobFilters data layer"
```

---

### Task 2: Seed data

**Files:**
- Create: `src/lib/db/seed.ts`
- Modify: `package.json` (update db:seed script)

- [ ] **Step 1: Update db:seed script in package.json**

In `package.json`, change line:
```
"db:seed": "npx tsx src/lib/db/seed.ts"
```
to:
```
"db:seed": "npx tsx --tsconfig tsconfig.json src/lib/db/seed.ts"
```

Also add `"dotenv/config"` loading in seed.ts (next step) — tsx compiles to CJS so dotenv config at top runs before db import.

- [ ] **Step 2: Create seed file**

```typescript
// src/lib/db/seed.ts
// Must be first: loads DATABASE_URL before db module initialises
import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import slugify from "slugify";
import { db } from "@/lib/db";
import { companies, jobs } from "@/lib/db/schema";
import type { NewCompany, NewJob } from "@/lib/db/schema";

const slug = (s: string) =>
  slugify(s, { lower: true, strict: true });

// ─── Companies ────────────────────────────────────────────────────────────────

const companyData: NewCompany[] = [
  {
    name: "Boston Dynamics",
    slug: "boston-dynamics",
    website: "https://www.bostondynamics.com",
    description: "Boston Dynamics builds advanced robots for real-world tasks.",
    headquarters: "Waltham, MA",
    sizeRange: "201-1000",
    foundedYear: 1992,
    categories: ["humanoid", "consumer"],
    isFeatured: true,
    greenhouseSlug: "bostondynamics",
  },
  {
    name: "Waymo",
    slug: "waymo",
    website: "https://waymo.com",
    description: "Waymo is an autonomous driving technology company.",
    headquarters: "Mountain View, CA",
    sizeRange: "1000+",
    foundedYear: 2009,
    categories: ["autonomous-vehicles"],
    isFeatured: true,
  },
  {
    name: "Intuitive Surgical",
    slug: "intuitive-surgical",
    website: "https://www.intuitive.com",
    description: "Pioneer of robotic-assisted minimally invasive surgery.",
    headquarters: "Sunnyvale, CA",
    sizeRange: "1000+",
    foundedYear: 1995,
    categories: ["medical"],
    isFeatured: false,
  },
  {
    name: "Skydio",
    slug: "skydio",
    website: "https://www.skydio.com",
    description: "Skydio makes autonomous drones with advanced AI obstacle avoidance.",
    headquarters: "San Mateo, CA",
    sizeRange: "201-1000",
    foundedYear: 2014,
    categories: ["drone"],
    isFeatured: true,
  },
  {
    name: "Locus Robotics",
    slug: "locus-robotics",
    website: "https://locusrobotics.com",
    description: "Autonomous mobile robots for warehouse order fulfillment.",
    headquarters: "Wilmington, MA",
    sizeRange: "51-200",
    foundedYear: 2014,
    categories: ["logistics"],
    isFeatured: false,
  },
  {
    name: "KUKA",
    slug: "kuka",
    website: "https://www.kuka.com",
    description: "KUKA manufactures industrial robots and automation solutions.",
    headquarters: "Augsburg, Germany",
    sizeRange: "1000+",
    foundedYear: 1898,
    categories: ["industrial"],
    isFeatured: false,
  },
  {
    name: "Shield AI",
    slug: "shield-ai",
    website: "https://shield.ai",
    description: "Shield AI builds AI-powered autonomous defense systems.",
    headquarters: "San Diego, CA",
    sizeRange: "201-1000",
    foundedYear: 2015,
    categories: ["defense"],
    isFeatured: true,
  },
  {
    name: "Figure AI",
    slug: "figure-ai",
    website: "https://www.figure.ai",
    description: "Figure is building general-purpose humanoid robots.",
    headquarters: "Sunnyvale, CA",
    sizeRange: "51-200",
    foundedYear: 2022,
    categories: ["humanoid"],
    isFeatured: true,
  },
];

// ─── Jobs factory ─────────────────────────────────────────────────────────────

type JobSpec = Omit<NewJob, "id" | "companyId" | "slug" | "createdAt">;

function makeJob(
  companySlug: string,
  title: string,
  spec: JobSpec
): { title: string; companySlug: string; spec: JobSpec } {
  return { title, companySlug, spec };
}

const jobSpecs = [
  // ── Boston Dynamics ────────────────────────────────────────────────────────
  makeJob("boston-dynamics", "Senior Robotics Software Engineer", {
    description: "Build motion planning and control software for legged robots using ROS2 and C++.",
    location: "Waltham, MA",
    isRemote: false,
    salaryMin: 160000,
    salaryMax: 220000,
    currency: "USD",
    experienceLevel: "senior",
    employmentType: "full-time",
    categories: ["software"],
    tags: ["ROS2", "C++", "Python", "SLAM", "Motion Planning"],
    source: "direct",
    applyUrl: "https://www.bostondynamics.com/careers",
    isActive: true,
    isFeatured: true,
  }),
  makeJob("boston-dynamics", "Mechanical Engineer, Legged Robots", {
    description: "Design and iterate on mechanical systems for dynamic legged robot platforms.",
    location: "Waltham, MA",
    isRemote: false,
    salaryMin: 120000,
    salaryMax: 160000,
    currency: "USD",
    experienceLevel: "mid",
    employmentType: "full-time",
    categories: ["hardware"],
    tags: ["MATLAB", "Simulation", "Embedded Systems"],
    source: "direct",
    applyUrl: "https://www.bostondynamics.com/careers",
    isActive: true,
    isFeatured: false,
  }),
  makeJob("boston-dynamics", "ML Research Scientist", {
    description: "Research and develop machine learning methods for robot perception and behavior.",
    location: "Waltham, MA",
    isRemote: false,
    salaryMin: 180000,
    salaryMax: 240000,
    currency: "USD",
    experienceLevel: "senior",
    employmentType: "full-time",
    categories: ["research"],
    tags: ["Machine Learning", "PyTorch", "Computer Vision", "Python", "CUDA"],
    source: "direct",
    applyUrl: "https://www.bostondynamics.com/careers",
    isActive: true,
    isFeatured: false,
  }),
  makeJob("boston-dynamics", "Controls Engineer", {
    description: "Develop low-level control systems for dynamic robot locomotion.",
    location: "Waltham, MA",
    isRemote: false,
    salaryMin: 130000,
    salaryMax: 170000,
    currency: "USD",
    experienceLevel: "mid",
    employmentType: "full-time",
    categories: ["software"],
    tags: ["Motion Planning", "MATLAB", "Embedded Systems", "C++"],
    source: "direct",
    applyUrl: "https://www.bostondynamics.com/careers",
    isActive: true,
    isFeatured: false,
  }),
  makeJob("boston-dynamics", "Field Application Engineer", {
    description: "Support customer deployments of Spot and Stretch robot platforms on-site.",
    location: "Remote, USA",
    isRemote: true,
    salaryMin: 90000,
    salaryMax: 120000,
    currency: "USD",
    experienceLevel: "junior",
    employmentType: "full-time",
    categories: ["operations"],
    tags: ["ROS2", "Python", "Linux"],
    source: "direct",
    applyUrl: "https://www.bostondynamics.com/careers",
    isActive: true,
    isFeatured: false,
  }),

  // ── Waymo ──────────────────────────────────────────────────────────────────
  makeJob("waymo", "Senior Perception Engineer", {
    description: "Build real-time perception systems for Waymo's autonomous vehicle fleet.",
    location: "Mountain View, CA",
    isRemote: false,
    salaryMin: 200000,
    salaryMax: 260000,
    currency: "USD",
    experienceLevel: "senior",
    employmentType: "full-time",
    categories: ["software"],
    tags: ["Computer Vision", "SLAM", "Sensor Fusion", "C++", "Python"],
    source: "direct",
    applyUrl: "https://waymo.com/careers",
    isActive: true,
    isFeatured: true,
  }),
  makeJob("waymo", "Software Engineer, Infrastructure", {
    description: "Design and maintain large-scale ML infrastructure and data pipelines.",
    location: "San Francisco, CA",
    isRemote: false,
    salaryMin: 170000,
    salaryMax: 220000,
    currency: "USD",
    experienceLevel: "mid",
    employmentType: "full-time",
    categories: ["software"],
    tags: ["Python", "Kubernetes", "Docker", "Linux"],
    source: "direct",
    applyUrl: "https://waymo.com/careers",
    isActive: true,
    isFeatured: false,
  }),
  makeJob("waymo", "Safety Research Scientist", {
    description: "Define and evaluate safety cases for autonomous driving at city scale.",
    location: "Mountain View, CA",
    isRemote: false,
    salaryMin: 220000,
    salaryMax: 280000,
    currency: "USD",
    experienceLevel: "staff",
    employmentType: "full-time",
    categories: ["research"],
    tags: ["Python", "Simulation", "Machine Learning"],
    source: "direct",
    applyUrl: "https://waymo.com/careers",
    isActive: true,
    isFeatured: false,
  }),
  makeJob("waymo", "Simulation Engineer", {
    description: "Build high-fidelity simulation environments for testing AV behavior.",
    location: "Mountain View, CA",
    isRemote: false,
    salaryMin: 160000,
    salaryMax: 200000,
    currency: "USD",
    experienceLevel: "mid",
    employmentType: "full-time",
    categories: ["software"],
    tags: ["Simulation", "Gazebo", "Python", "C++"],
    source: "direct",
    applyUrl: "https://waymo.com/careers",
    isActive: true,
    isFeatured: false,
  }),
  makeJob("waymo", "Technical Program Manager, Autonomy", {
    description: "Drive cross-functional programs from perception to deployment.",
    location: "San Francisco, CA",
    isRemote: false,
    salaryMin: 180000,
    salaryMax: 230000,
    currency: "USD",
    experienceLevel: "lead",
    employmentType: "full-time",
    categories: ["operations"],
    tags: ["Python", "Linux"],
    source: "direct",
    applyUrl: "https://waymo.com/careers",
    isActive: true,
    isFeatured: false,
  }),

  // ── Intuitive Surgical ────────────────────────────────────────────────────
  makeJob("intuitive-surgical", "Robotics Software Engineer, Surgical Systems", {
    description: "Develop motion control and planning software for da Vinci surgical robots.",
    location: "Sunnyvale, CA",
    isRemote: false,
    salaryMin: 150000,
    salaryMax: 200000,
    currency: "USD",
    experienceLevel: "mid",
    employmentType: "full-time",
    categories: ["software"],
    tags: ["ROS2", "C++", "Motion Planning", "Embedded Systems"],
    source: "direct",
    applyUrl: "https://www.intuitive.com/en-us/about-us/careers",
    isActive: true,
    isFeatured: false,
  }),
  makeJob("intuitive-surgical", "Senior Controls Engineer", {
    description: "Design real-time control systems for multi-arm surgical robotics.",
    location: "Sunnyvale, CA",
    isRemote: false,
    salaryMin: 160000,
    salaryMax: 210000,
    currency: "USD",
    experienceLevel: "senior",
    employmentType: "full-time",
    categories: ["software"],
    tags: ["Embedded Systems", "MATLAB", "C++"],
    source: "direct",
    applyUrl: "https://www.intuitive.com/en-us/about-us/careers",
    isActive: true,
    isFeatured: false,
  }),
  makeJob("intuitive-surgical", "Computer Vision Engineer", {
    description: "Build real-time imaging and tissue detection systems for robotic surgery.",
    location: "Sunnyvale, CA",
    isRemote: false,
    salaryMin: 140000,
    salaryMax: 190000,
    currency: "USD",
    experienceLevel: "mid",
    employmentType: "full-time",
    categories: ["software"],
    tags: ["Computer Vision", "OpenCV", "PyTorch", "Python"],
    source: "direct",
    applyUrl: "https://www.intuitive.com/en-us/about-us/careers",
    isActive: true,
    isFeatured: false,
  }),
  makeJob("intuitive-surgical", "Systems Verification Engineer", {
    description: "Verify surgical robot systems against FDA regulatory requirements.",
    location: "Sunnyvale, CA",
    isRemote: false,
    salaryMin: 100000,
    salaryMax: 140000,
    currency: "USD",
    experienceLevel: "junior",
    employmentType: "full-time",
    categories: ["operations"],
    tags: ["Python", "Linux", "MATLAB"],
    source: "direct",
    applyUrl: "https://www.intuitive.com/en-us/about-us/careers",
    isActive: true,
    isFeatured: false,
  }),
  makeJob("intuitive-surgical", "Research Intern — Robotic Surgery AI", {
    description: "12-week research internship applying ML to surgical video understanding.",
    location: "Sunnyvale, CA",
    isRemote: false,
    salaryMin: 45 * 40 * 52,
    salaryMax: 50 * 40 * 52,
    currency: "USD",
    experienceLevel: "intern",
    employmentType: "internship",
    categories: ["research"],
    tags: ["Machine Learning", "PyTorch", "Python", "Computer Vision"],
    source: "direct",
    applyUrl: "https://www.intuitive.com/en-us/about-us/careers",
    isActive: true,
    isFeatured: false,
  }),

  // ── Skydio ─────────────────────────────────────────────────────────────────
  makeJob("skydio", "Embedded Software Engineer", {
    description: "Write low-level flight software for Skydio's autonomous drone platforms.",
    location: "San Mateo, CA",
    isRemote: false,
    salaryMin: 150000,
    salaryMax: 190000,
    currency: "USD",
    experienceLevel: "mid",
    employmentType: "full-time",
    categories: ["software"],
    tags: ["Embedded Systems", "C++", "Linux", "ROS2"],
    source: "direct",
    applyUrl: "https://www.skydio.com/careers",
    isActive: true,
    isFeatured: false,
  }),
  makeJob("skydio", "Computer Vision Research Scientist", {
    description: "Advance SLAM and obstacle avoidance for fully autonomous drones.",
    location: "San Mateo, CA",
    isRemote: false,
    salaryMin: 180000,
    salaryMax: 240000,
    currency: "USD",
    experienceLevel: "senior",
    employmentType: "full-time",
    categories: ["research"],
    tags: ["SLAM", "Computer Vision", "PyTorch", "C++"],
    source: "direct",
    applyUrl: "https://www.skydio.com/careers",
    isActive: true,
    isFeatured: true,
  }),
  makeJob("skydio", "Flight Software Engineer", {
    description: "Own the full flight stack from path planning to vehicle control.",
    location: "San Mateo, CA",
    isRemote: false,
    salaryMin: 170000,
    salaryMax: 220000,
    currency: "USD",
    experienceLevel: "senior",
    employmentType: "full-time",
    categories: ["software"],
    tags: ["C++", "Path Planning", "Embedded Systems", "Linux"],
    source: "direct",
    applyUrl: "https://www.skydio.com/careers",
    isActive: true,
    isFeatured: false,
  }),
  makeJob("skydio", "Hardware Engineer, Drone Platforms", {
    description: "Design PCBs and electromechanical systems for next-gen drone airframes.",
    location: "San Mateo, CA",
    isRemote: false,
    salaryMin: 130000,
    salaryMax: 170000,
    currency: "USD",
    experienceLevel: "mid",
    employmentType: "full-time",
    categories: ["hardware"],
    tags: ["Embedded Systems", "Linux"],
    source: "direct",
    applyUrl: "https://www.skydio.com/careers",
    isActive: true,
    isFeatured: false,
  }),
  makeJob("skydio", "Software Engineering Intern", {
    description: "12-week internship contributing to autonomy or cloud infrastructure.",
    location: "San Mateo, CA",
    isRemote: false,
    salaryMin: 40 * 40 * 52,
    salaryMax: 48 * 40 * 52,
    currency: "USD",
    experienceLevel: "intern",
    employmentType: "internship",
    categories: ["software"],
    tags: ["Python", "ROS2", "Linux"],
    source: "direct",
    applyUrl: "https://www.skydio.com/careers",
    isActive: true,
    isFeatured: false,
  }),

  // ── Locus Robotics ────────────────────────────────────────────────────────
  makeJob("locus-robotics", "Robotics Software Engineer", {
    description: "Build and improve software for autonomous mobile robots in warehouse environments.",
    location: "Remote, USA",
    isRemote: true,
    salaryMin: 130000,
    salaryMax: 170000,
    currency: "USD",
    experienceLevel: "mid",
    employmentType: "full-time",
    categories: ["software"],
    tags: ["ROS2", "Python", "C++", "Linux"],
    source: "direct",
    applyUrl: "https://locusrobotics.com/careers",
    isActive: true,
    isFeatured: false,
  }),
  makeJob("locus-robotics", "Senior DevOps Engineer", {
    description: "Own CI/CD, infrastructure-as-code, and deployment pipelines for fleet management.",
    location: "Remote, USA",
    isRemote: true,
    salaryMin: 150000,
    salaryMax: 190000,
    currency: "USD",
    experienceLevel: "senior",
    employmentType: "full-time",
    categories: ["software"],
    tags: ["Kubernetes", "Docker", "Linux", "Python"],
    source: "direct",
    applyUrl: "https://locusrobotics.com/careers",
    isActive: true,
    isFeatured: false,
  }),
  makeJob("locus-robotics", "Machine Learning Engineer", {
    description: "Train and deploy models for pick optimization and demand forecasting.",
    location: "Remote, USA",
    isRemote: true,
    salaryMin: 140000,
    salaryMax: 180000,
    currency: "USD",
    experienceLevel: "mid",
    employmentType: "full-time",
    categories: ["software"],
    tags: ["Machine Learning", "PyTorch", "CUDA", "Python"],
    source: "direct",
    applyUrl: "https://locusrobotics.com/careers",
    isActive: true,
    isFeatured: false,
  }),
  makeJob("locus-robotics", "Fleet Operations Manager", {
    description: "Lead operational deployment and uptime of 1,000+ warehouse robot fleets.",
    location: "Wilmington, MA",
    isRemote: false,
    salaryMin: 120000,
    salaryMax: 150000,
    currency: "USD",
    experienceLevel: "lead",
    employmentType: "full-time",
    categories: ["operations"],
    tags: ["Linux", "Python"],
    source: "direct",
    applyUrl: "https://locusrobotics.com/careers",
    isActive: true,
    isFeatured: false,
  }),
  makeJob("locus-robotics", "Customer Solutions Engineer", {
    description: "Integrate Locus robots with WMS systems at new customer sites.",
    location: "Remote, USA",
    isRemote: true,
    salaryMin: 90000,
    salaryMax: 120000,
    currency: "USD",
    experienceLevel: "junior",
    employmentType: "full-time",
    categories: ["operations"],
    tags: ["Python", "Linux", "ROS2"],
    source: "direct",
    applyUrl: "https://locusrobotics.com/careers",
    isActive: true,
    isFeatured: false,
  }),

  // ── KUKA ──────────────────────────────────────────────────────────────────
  makeJob("kuka", "Automation Software Engineer", {
    description: "Develop application software for KUKA industrial robot cells.",
    location: "Shelby Township, MI",
    isRemote: false,
    salaryMin: 120000,
    salaryMax: 160000,
    currency: "USD",
    experienceLevel: "mid",
    employmentType: "full-time",
    categories: ["software"],
    tags: ["ROS1", "Python", "C++", "Linux"],
    source: "direct",
    applyUrl: "https://www.kuka.com/en-us/about-kuka/careers",
    isActive: true,
    isFeatured: false,
  }),
  makeJob("kuka", "Robotics Applications Engineer", {
    description: "Configure and integrate KUKA robots for automotive and logistics customers.",
    location: "Shelby Township, MI",
    isRemote: false,
    salaryMin: 110000,
    salaryMax: 150000,
    currency: "USD",
    experienceLevel: "mid",
    employmentType: "full-time",
    categories: ["operations"],
    tags: ["Python", "Simulation", "MATLAB"],
    source: "direct",
    applyUrl: "https://www.kuka.com/en-us/about-kuka/careers",
    isActive: true,
    isFeatured: false,
  }),
  makeJob("kuka", "Motion Planning Engineer", {
    description: "Design trajectory planning algorithms for 6-DOF industrial manipulators.",
    location: "Augsburg, Germany",
    isRemote: false,
    salaryMin: 150000,
    salaryMax: 200000,
    currency: "USD",
    experienceLevel: "senior",
    employmentType: "full-time",
    categories: ["software"],
    tags: ["Motion Planning", "C++", "MATLAB", "Python"],
    source: "direct",
    applyUrl: "https://www.kuka.com/en-us/about-kuka/careers",
    isActive: true,
    isFeatured: false,
  }),
  makeJob("kuka", "Electrical Systems Engineer", {
    description: "Design power electronics and drive systems for next-gen robot platforms.",
    location: "Augsburg, Germany",
    isRemote: false,
    salaryMin: 110000,
    salaryMax: 150000,
    currency: "USD",
    experienceLevel: "mid",
    employmentType: "full-time",
    categories: ["hardware"],
    tags: ["Embedded Systems", "MATLAB"],
    source: "direct",
    applyUrl: "https://www.kuka.com/en-us/about-kuka/careers",
    isActive: true,
    isFeatured: false,
  }),
  makeJob("kuka", "Controls & Integration Engineer", {
    description: "Integrate PLC and robot controllers into full manufacturing cells.",
    location: "Shelby Township, MI",
    isRemote: false,
    salaryMin: 120000,
    salaryMax: 160000,
    currency: "USD",
    experienceLevel: "mid",
    employmentType: "full-time",
    categories: ["software"],
    tags: ["C++", "Embedded Systems", "Linux", "MATLAB"],
    source: "direct",
    applyUrl: "https://www.kuka.com/en-us/about-kuka/careers",
    isActive: true,
    isFeatured: false,
  }),

  // ── Shield AI ─────────────────────────────────────────────────────────────
  makeJob("shield-ai", "Senior Autonomy Engineer", {
    description: "Build autonomous navigation for drones operating in GPS-denied environments.",
    location: "San Diego, CA",
    isRemote: false,
    salaryMin: 180000,
    salaryMax: 240000,
    currency: "USD",
    experienceLevel: "senior",
    employmentType: "full-time",
    categories: ["software"],
    tags: ["ROS2", "C++", "SLAM", "Computer Vision", "Sensor Fusion"],
    source: "direct",
    applyUrl: "https://shield.ai/careers",
    isActive: true,
    isFeatured: true,
  }),
  makeJob("shield-ai", "AI/ML Research Scientist", {
    description: "Advance reinforcement learning methods for multi-agent aerial combat scenarios.",
    location: "San Diego, CA",
    isRemote: false,
    salaryMin: 200000,
    salaryMax: 260000,
    currency: "USD",
    experienceLevel: "senior",
    employmentType: "full-time",
    categories: ["research"],
    tags: ["Machine Learning", "PyTorch", "Python", "Simulation"],
    source: "direct",
    applyUrl: "https://shield.ai/careers",
    isActive: true,
    isFeatured: false,
  }),
  makeJob("shield-ai", "Embedded Systems Engineer", {
    description: "Develop real-time flight software for edge AI inference on defense UAVs.",
    location: "Austin, TX",
    isRemote: false,
    salaryMin: 150000,
    salaryMax: 190000,
    currency: "USD",
    experienceLevel: "mid",
    employmentType: "full-time",
    categories: ["software"],
    tags: ["Embedded Systems", "C++", "Linux", "CUDA"],
    source: "direct",
    applyUrl: "https://shield.ai/careers",
    isActive: true,
    isFeatured: false,
  }),
  makeJob("shield-ai", "Systems Integration Engineer", {
    description: "Integrate autonomy software with airframe hardware and mission systems.",
    location: "San Diego, CA",
    isRemote: false,
    salaryMin: 130000,
    salaryMax: 170000,
    currency: "USD",
    experienceLevel: "mid",
    employmentType: "full-time",
    categories: ["operations"],
    tags: ["Python", "Linux", "ROS2"],
    source: "direct",
    applyUrl: "https://shield.ai/careers",
    isActive: true,
    isFeatured: false,
  }),
  makeJob("shield-ai", "Principal Autonomy Engineer", {
    description: "Architect autonomy stack decisions across all Shield AI airborne platforms.",
    location: "San Diego, CA",
    isRemote: false,
    salaryMin: 220000,
    salaryMax: 280000,
    currency: "USD",
    experienceLevel: "staff",
    employmentType: "full-time",
    categories: ["software"],
    tags: ["ROS2", "C++", "Path Planning", "SLAM", "Sensor Fusion"],
    source: "direct",
    applyUrl: "https://shield.ai/careers",
    isActive: true,
    isFeatured: false,
  }),

  // ── Figure AI ─────────────────────────────────────────────────────────────
  makeJob("figure-ai", "Robotics Software Engineer", {
    description: "Build perception and control software for Figure's humanoid robot platform.",
    location: "Sunnyvale, CA",
    isRemote: false,
    salaryMin: 180000,
    salaryMax: 250000,
    currency: "USD",
    experienceLevel: "senior",
    employmentType: "full-time",
    categories: ["software"],
    tags: ["ROS2", "C++", "Python", "SLAM", "Motion Planning"],
    source: "direct",
    applyUrl: "https://www.figure.ai/careers",
    isActive: true,
    isFeatured: true,
  }),
  makeJob("figure-ai", "AI Research Scientist", {
    description: "Train foundation models for whole-body robot control and manipulation.",
    location: "Sunnyvale, CA",
    isRemote: false,
    salaryMin: 240000,
    salaryMax: 320000,
    currency: "USD",
    experienceLevel: "staff",
    employmentType: "full-time",
    categories: ["research"],
    tags: ["Machine Learning", "PyTorch", "CUDA", "Python", "Simulation"],
    source: "direct",
    applyUrl: "https://www.figure.ai/careers",
    isActive: true,
    isFeatured: true,
  }),
  makeJob("figure-ai", "Locomotion Research Engineer", {
    description: "Research and implement bipedal locomotion, balance, and fall recovery.",
    location: "Sunnyvale, CA",
    isRemote: false,
    salaryMin: 200000,
    salaryMax: 260000,
    currency: "USD",
    experienceLevel: "senior",
    employmentType: "full-time",
    categories: ["research"],
    tags: ["Motion Planning", "Python", "Simulation", "MATLAB", "C++"],
    source: "direct",
    applyUrl: "https://www.figure.ai/careers",
    isActive: true,
    isFeatured: false,
  }),
  makeJob("figure-ai", "Hardware Engineer, Humanoid Systems", {
    description: "Design actuators, linkages, and structural components for human-scale robots.",
    location: "Sunnyvale, CA",
    isRemote: false,
    salaryMin: 160000,
    salaryMax: 220000,
    currency: "USD",
    experienceLevel: "senior",
    employmentType: "full-time",
    categories: ["hardware"],
    tags: ["MATLAB", "Simulation", "Embedded Systems"],
    source: "direct",
    applyUrl: "https://www.figure.ai/careers",
    isActive: true,
    isFeatured: false,
  }),
  makeJob("figure-ai", "Embedded Software Engineer", {
    description: "Own firmware and real-time OS for Figure's actuator and sensor modules.",
    location: "Sunnyvale, CA",
    isRemote: false,
    salaryMin: 150000,
    salaryMax: 200000,
    currency: "USD",
    experienceLevel: "mid",
    employmentType: "full-time",
    categories: ["software"],
    tags: ["Embedded Systems", "C++", "Linux", "ROS2"],
    source: "direct",
    applyUrl: "https://www.figure.ai/careers",
    isActive: true,
    isFeatured: false,
  }),
];

// ─── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  console.log("🌱 Seeding database…");

  // Clear existing data
  await db.delete(jobs);
  await db.delete(companies);
  console.log("  ✓ Cleared existing data");

  // Insert companies and get their IDs
  const insertedCompanies = await db
    .insert(companies)
    .values(companyData)
    .returning({ id: companies.id, slug: companies.slug });
  console.log(`  ✓ Inserted ${insertedCompanies.length} companies`);

  const companyIdBySlug = Object.fromEntries(
    insertedCompanies.map((c) => [c.slug, c.id])
  );

  // Build job rows
  const jobRows: NewJob[] = jobSpecs.map(({ title, companySlug, spec }) => ({
    ...spec,
    title,
    slug: `${slug(title)}-at-${companySlug}`,
    companyId: companyIdBySlug[companySlug],
  }));

  await db.insert(jobs).values(jobRows);
  console.log(`  ✓ Inserted ${jobRows.length} jobs`);
  console.log("🎉 Seed complete!");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
```

- [ ] **Step 3: Run the seed**

Ensure `DATABASE_URL` is set in `.env.local`, then:

```bash
cd /Users/anastasia/robotics-jobs && npm run db:seed
```

Expected output:
```
🌱 Seeding database…
  ✓ Cleared existing data
  ✓ Inserted 8 companies
  ✓ Inserted 40 jobs
🎉 Seed complete!
```

If you see `Error: DATABASE_URL is not set`, check that `.env.local` contains a `DATABASE_URL=postgres://...` line.

If you see a TypeScript error about `import * as dotenv`, add `"esModuleInterop": true` to `tsconfig.json`'s `compilerOptions` if not already there.

- [ ] **Step 4: Commit**

```bash
git add src/lib/db/seed.ts package.json
git commit -m "feat: add seed data — 8 robotics companies, 40 jobs"
```

---

### Task 3: JobCard component

**Files:**
- Create: `src/components/jobs/JobCard.tsx`

- [ ] **Step 1: Create the component**

```typescript
// src/components/jobs/JobCard.tsx
import Link from "next/link";
import Image from "next/image";
import { MapPin, Clock, ExternalLink } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { JobWithCompany } from "@/lib/queries/jobs";

type Props = { data: JobWithCompany };

export default function JobCard({ data: { job, company } }: Props) {
  const visibleTags = (job.tags ?? []).slice(0, 3);
  const extraCount = (job.tags?.length ?? 0) - visibleTags.length;
  const hasSalary = job.salaryMin || job.salaryMax;

  return (
    <Card className={cn("p-5 transition-shadow hover:shadow-md", job.isFeatured && "border-primary/40 bg-primary/[0.02]")}>
      <div className="flex items-start justify-between gap-4">
        {/* Left: logo + info */}
        <div className="flex min-w-0 flex-1 items-start gap-3">
          {/* Company logo */}
          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted">
            {company?.logoUrl ? (
              <Image
                src={company.logoUrl}
                alt={company.name}
                width={44}
                height={44}
                className="object-contain"
              />
            ) : (
              <span className="text-base font-bold text-muted-foreground">
                {company?.name?.[0] ?? "?"}
              </span>
            )}
          </div>

          {/* Job info */}
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground">{company?.name ?? "Unknown Company"}</p>
            <Link
              href={`/jobs/${job.slug}`}
              className="mt-0.5 block font-semibold leading-tight text-foreground hover:text-primary"
            >
              {job.title}
            </Link>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              {job.location && (
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <MapPin className="h-3 w-3" />
                  {job.location}
                </span>
              )}
              {job.isRemote && (
                <Badge variant="secondary" className="text-xs">Remote</Badge>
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
            </div>
          </div>
        </div>

        {/* Apply button */}
        <Button asChild size="sm" className="shrink-0">
          <a href={job.applyUrl} target="_blank" rel="noopener noreferrer">
            Apply <ExternalLink className="ml-1 h-3 w-3" />
          </a>
        </Button>
      </div>

      {/* Tags + salary + date row */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {visibleTags.map((tag) => (
            <Badge key={tag} variant="outline" className="text-xs font-normal">
              {tag}
            </Badge>
          ))}
          {extraCount > 0 && (
            <span className="text-xs text-muted-foreground">+{extraCount} more</span>
          )}
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {hasSalary && (
            <span className="text-sm font-medium text-foreground">
              {job.salaryMin ? `$${Math.round(job.salaryMin / 1000)}k` : ""}
              {job.salaryMin && job.salaryMax ? "–" : ""}
              {job.salaryMax ? `$${Math.round(job.salaryMax / 1000)}k` : ""}
            </span>
          )}
          {job.postedAt && (
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="h-3 w-3" />
              {formatDistanceToNow(new Date(job.postedAt), { addSuffix: true })}
            </span>
          )}
        </div>
      </div>
    </Card>
  );
}
```

- [ ] **Step 2: Type-check**

```bash
cd /Users/anastasia/robotics-jobs && npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/jobs/JobCard.tsx
git commit -m "feat: add JobCard component"
```

---

### Task 4: SortSelect (client component)

**Files:**
- Create: `src/components/jobs/SortSelect.tsx`

- [ ] **Step 1: Create the component**

Base UI's `Select.Root` uses `value` + `onValueChange` props.

```typescript
// src/components/jobs/SortSelect.tsx
"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useTransition } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const SORT_OPTIONS = [
  { value: "recent", label: "Most recent" },
  { value: "relevant", label: "Most relevant" },
  { value: "salary", label: "Salary: high to low" },
] as const;

export default function SortSelect({ currentSort }: { currentSort: string }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [, startTransition] = useTransition();

  const handleChange = (value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value === "recent") {
      params.delete("sort");
    } else {
      params.set("sort", value);
    }
    params.delete("page");
    startTransition(() => {
      router.push(`/jobs?${params.toString()}`);
    });
  };

  return (
    <Select value={currentSort} onValueChange={handleChange}>
      <SelectTrigger className="w-44">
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
  );
}
```

- [ ] **Step 2: Type-check**

```bash
cd /Users/anastasia/robotics-jobs && npx tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
git add src/components/jobs/SortSelect.tsx
git commit -m "feat: add SortSelect client component"
```

---

### Task 5: JobFilters sidebar (client component)

**Files:**
- Create: `src/components/jobs/JobFilters.tsx`

- [ ] **Step 1: Create the component**

```typescript
// src/components/jobs/JobFilters.tsx
"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useCallback, useTransition } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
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

  const hasFilters =
    searchParams.toString()
      .split("&")
      .filter((p) => !p.startsWith("sort=") && !p.startsWith("page="))
      .join("&") !== "";

  return {
    searchParams,
    setFilter,
    toggleArray,
    clearAll,
    hasFilters,
    isPending,
  };
}

function FilterPanel() {
  const { searchParams, setFilter, toggleArray, clearAll, hasFilters, isPending } =
    useFilters();

  const query = searchParams.get("query") ?? "";
  const location = searchParams.get("location") ?? "";
  const remote = searchParams.get("remote") === "true";
  const experiences = searchParams.getAll("experience");
  const types = searchParams.getAll("type");
  const categories = searchParams.getAll("category");
  const tags = searchParams.getAll("tags");

  return (
    <div className={cn("space-y-4", isPending && "opacity-60 pointer-events-none")}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold">Filters</span>
        {hasFilters && (
          <button
            onClick={clearAll}
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="h-3 w-3" />
            Clear all
          </button>
        )}
      </div>

      <Separator />

      {/* Search */}
      <div className="space-y-1.5">
        <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Search</Label>
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            placeholder="Job title or keyword"
            className="pl-8 h-9 text-sm"
            defaultValue={query}
            onKeyDown={(e) => {
              if (e.key === "Enter") setFilter("query", e.currentTarget.value || null);
            }}
            onBlur={(e) => setFilter("query", e.currentTarget.value || null)}
          />
        </div>
      </div>

      {/* Location */}
      <div className="space-y-1.5">
        <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Location</Label>
        <Input
          placeholder="City, state, or country"
          className="h-9 text-sm"
          defaultValue={location}
          onKeyDown={(e) => {
            if (e.key === "Enter") setFilter("location", e.currentTarget.value || null);
          }}
          onBlur={(e) => setFilter("location", e.currentTarget.value || null)}
        />
      </div>

      {/* Remote toggle */}
      <div className="flex items-center gap-2">
        <Checkbox
          id="remote"
          checked={remote}
          onCheckedChange={(checked) => setFilter("remote", checked ? "true" : null)}
        />
        <Label htmlFor="remote" className="text-sm cursor-pointer">Remote only</Label>
      </div>

      <Separator />

      {/* Experience level */}
      <div className="space-y-2">
        <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Experience level</Label>
        <div className="space-y-1.5">
          {EXPERIENCE_LEVELS.map(({ value, label }) => (
            <div key={value} className="flex items-center gap-2">
              <Checkbox
                id={`exp-${value}`}
                checked={experiences.includes(value)}
                onCheckedChange={() => toggleArray("experience", value)}
              />
              <Label htmlFor={`exp-${value}`} className="text-sm cursor-pointer">{label}</Label>
            </div>
          ))}
        </div>
      </div>

      <Separator />

      {/* Employment type */}
      <div className="space-y-2">
        <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Type</Label>
        <div className="space-y-1.5">
          {EMPLOYMENT_TYPES.map(({ value, label }) => (
            <div key={value} className="flex items-center gap-2">
              <Checkbox
                id={`type-${value}`}
                checked={types.includes(value)}
                onCheckedChange={() => toggleArray("type", value)}
              />
              <Label htmlFor={`type-${value}`} className="text-sm cursor-pointer">{label}</Label>
            </div>
          ))}
        </div>
      </div>

      <Separator />

      {/* Category chips */}
      <div className="space-y-2">
        <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Category</Label>
        <div className="flex flex-wrap gap-1.5">
          {JOB_CATEGORIES.map(({ value, label, icon }) => (
            <button
              key={value}
              onClick={() => toggleArray("category", value)}
              className={cn(
                "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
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
        <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Skills</Label>
        <div className="flex flex-wrap gap-1.5">
          {POPULAR_TAGS.map((tag) => (
            <button
              key={tag}
              onClick={() => toggleArray("tags", tag)}
              className={cn(
                "rounded-full border px-2 py-0.5 text-xs transition-colors",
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

// Desktop: always visible sidebar. Mobile: Sheet drawer.
export default function JobFilters() {
  return (
    <>
      {/* Desktop sidebar */}
      <div className="hidden lg:block rounded-lg border border-border p-4">
        <FilterPanel />
      </div>

      {/* Mobile: Sheet trigger */}
      <div className="lg:hidden">
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="outline" size="sm" className="gap-2">
              <SlidersHorizontal className="h-4 w-4" />
              Filters
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-80 overflow-y-auto">
            <div className="mt-6">
              <FilterPanel />
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </>
  );
}
```

- [ ] **Step 2: Type-check**

```bash
cd /Users/anastasia/robotics-jobs && npx tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
git add src/components/jobs/JobFilters.tsx
git commit -m "feat: add JobFilters sidebar with URL-driven state"
```

---

### Task 6: JobList component

**Files:**
- Create: `src/components/jobs/JobList.tsx`

- [ ] **Step 1: Create the component**

```typescript
// src/components/jobs/JobList.tsx
import Link from "next/link";
import { Button } from "@/components/ui/button";
import JobCard from "./JobCard";
import type { JobWithCompany } from "@/lib/queries/jobs";

type Props = {
  jobs: JobWithCompany[];
  count: number;
  totalPages: number;
  currentPage: number;
  searchParamsString: string;
};

export default function JobList({
  jobs,
  count,
  totalPages,
  currentPage,
  searchParamsString,
}: Props) {
  if (jobs.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 py-24 text-center">
        <span className="text-5xl">🤖</span>
        <h2 className="text-xl font-semibold">No matching jobs</h2>
        <p className="max-w-xs text-sm text-muted-foreground">
          Try removing some filters — for example, select more experience levels or clear the tag selection.
        </p>
        <Button asChild variant="outline" size="sm">
          <Link href="/jobs">Clear all filters</Link>
        </Button>
      </div>
    );
  }

  const buildHref = (page: number) => {
    const params = new URLSearchParams(searchParamsString);
    if (page <= 1) {
      params.delete("page");
    } else {
      params.set("page", String(page));
    }
    const qs = params.toString();
    return `/jobs${qs ? `?${qs}` : ""}`;
  };

  return (
    <div className="flex flex-col gap-3">
      {jobs.map((data) => (
        <JobCard key={data.job.id} data={data} />
      ))}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
          <span className="text-sm text-muted-foreground">
            Page {currentPage} of {totalPages} ({count} total)
          </span>
          <div className="flex gap-2">
            {currentPage > 1 ? (
              <Button asChild variant="outline" size="sm">
                <Link href={buildHref(currentPage - 1)}>← Previous</Link>
              </Button>
            ) : (
              <Button variant="outline" size="sm" disabled>
                ← Previous
              </Button>
            )}
            {currentPage < totalPages ? (
              <Button asChild variant="outline" size="sm">
                <Link href={buildHref(currentPage + 1)}>Next →</Link>
              </Button>
            ) : (
              <Button variant="outline" size="sm" disabled>
                Next →
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Type-check**

```bash
cd /Users/anastasia/robotics-jobs && npx tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
git add src/components/jobs/JobList.tsx
git commit -m "feat: add JobList with empty state and prev/next pagination"
```

---

### Task 7: Jobs page + loading skeleton

**Files:**
- Create: `src/app/jobs/page.tsx`
- Create: `src/app/jobs/loading.tsx`

- [ ] **Step 1: Create the page**

```typescript
// src/app/jobs/page.tsx
import type { Metadata } from "next";
import { getJobs, parseJobFilters } from "@/lib/queries/jobs";
import JobFilters from "@/components/jobs/JobFilters";
import JobList from "@/components/jobs/JobList";
import SortSelect from "@/components/jobs/SortSelect";

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const params = await searchParams;
  const filters = parseJobFilters(params);
  const sort = (params.sort as string) ?? "recent";
  const { count } = await getJobs(filters, sort);
  return {
    title: `Robotics Jobs — ${count} open positions`,
    description: `Browse ${count} open robotics engineering jobs. Filter by role, experience, skills, and more.`,
  };
}

export default async function JobsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const sort = (params.sort as string) ?? "recent";
  const filters = parseJobFilters(params);
  const page = filters.page ?? 1;
  const { jobs, count, totalPages } = await getJobs(filters, sort);

  // Build a searchParams string for pagination href building (excludes 'page')
  const linkParams = new URLSearchParams();
  for (const [key, val] of Object.entries(params)) {
    if (key === "page") continue;
    if (Array.isArray(val)) {
      val.forEach((v) => linkParams.append(key, v));
    } else if (val) {
      linkParams.set(key, val);
    }
  }
  const searchParamsString = linkParams.toString();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Page header */}
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-xl font-semibold">
          {count} open {count === 1 ? "position" : "positions"}
        </h1>
        <SortSelect currentSort={sort} />
      </div>

      {/* Mobile filter trigger + desktop layout */}
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        {/* Sidebar — hidden on mobile until Sheet opens */}
        <aside className="w-full lg:w-64 lg:shrink-0 lg:sticky lg:top-24">
          <JobFilters />
        </aside>

        {/* Main content */}
        <main className="min-w-0 flex-1">
          <JobList
            jobs={jobs}
            count={count}
            totalPages={totalPages}
            currentPage={page}
            searchParamsString={searchParamsString}
          />
        </main>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create the loading skeleton**

```typescript
// src/app/jobs/loading.tsx
import { Skeleton } from "@/components/ui/skeleton";

function JobCardSkeleton() {
  return (
    <div className="rounded-lg border border-border p-5 space-y-3">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3 flex-1">
          <Skeleton className="h-11 w-11 rounded-lg shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-4 w-3/4" />
            <div className="flex gap-2">
              <Skeleton className="h-5 w-20 rounded-full" />
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
          </div>
        </div>
        <Skeleton className="h-8 w-16 rounded-md shrink-0" />
      </div>
      <div className="flex items-center justify-between">
        <div className="flex gap-1.5">
          <Skeleton className="h-5 w-12 rounded-full" />
          <Skeleton className="h-5 w-16 rounded-full" />
          <Skeleton className="h-5 w-10 rounded-full" />
        </div>
        <Skeleton className="h-4 w-24" />
      </div>
    </div>
  );
}

export default function JobsLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex items-center justify-between gap-4">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-8 w-44 rounded-lg" />
      </div>
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <aside className="hidden lg:block w-64 shrink-0">
          <Skeleton className="h-[560px] w-full rounded-lg" />
        </aside>
        <main className="flex-1 space-y-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <JobCardSkeleton key={i} />
          ))}
        </main>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Type-check**

```bash
cd /Users/anastasia/robotics-jobs && npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add src/app/jobs/page.tsx src/app/jobs/loading.tsx
git commit -m "feat: add /jobs page with SSR data, filters sidebar, sort, and loading skeleton"
```

---

### Task 8: End-to-end verification

**Files:** none — runtime testing only.

- [ ] **Step 1: Start the dev server**

```bash
cd /Users/anastasia/robotics-jobs && npm run dev
```

Open `http://localhost:3000/jobs` in a browser.

- [ ] **Step 2: Verify happy path**

Checklist:
- [ ] Page title shows "X open positions" (should be 40 after seeding)
- [ ] 20 job cards visible (first page of 40 results)
- [ ] Each card shows: company initial, job title (linked), location, experience badge, tags, salary range, posted date, Apply button
- [ ] "Next →" pagination button is visible and navigates to page 2

- [ ] **Step 3: Verify filters update the URL**

Actions:
1. Click "Remote only" checkbox → URL should gain `?remote=true`, list should narrow to remote jobs
2. Click "Senior" experience level → URL should gain `&experience=senior`
3. Click a skill tag (e.g. "ROS2") → URL gains `&tags=ROS2`
4. Type "perception" in Search input and press Enter → URL gains `&query=perception`
5. Browser back button → previous filter state restores

- [ ] **Step 4: Verify empty state**

Set a combination of filters that returns zero results (e.g. experience=intern + tags=SLAM). Page should show the "No matching jobs" empty state with a "Clear all filters" button.

- [ ] **Step 5: Verify sort dropdown**

Select "Salary: high to low" → URL gains `?sort=salary`, job order should change. Select "Most recent" → `sort` is removed from URL.

- [ ] **Step 6: Verify mobile layout**

Resize browser to < 1024px. The sidebar should disappear; a "Filters" button should appear. Clicking it should open a Sheet drawer with the full filter panel.

- [ ] **Step 7: Verify loading skeleton**

Hard-refresh `/jobs` with network throttling enabled (Chrome DevTools → Network → Slow 3G). The loading skeleton should flash before content appears.

---

## Self-Review Against Spec

| Spec requirement | Covered |
|-----------------|---------|
| `getJobs(filters, page)` with dynamic conditions | ✅ Task 1 |
| `getJobBySlug(slug)` with company join | ✅ Task 1 |
| Filters in URL, shareable/bookmarkable | ✅ Tasks 4–5 |
| `useSearchParams` + `useRouter` for filter state | ✅ Task 5 |
| Zustand only for ephemeral UI state | ✅ not used for filters |
| JobCard: logo, title, location, remote badge, salary, tags (+N more), posted age, Apply | ✅ Task 3 |
| JobFilters: search, remote, location, experience checkboxes, type checkboxes, category chips, tags, Clear all | ✅ Task 5 |
| Mobile filters via Sheet | ✅ Task 5 |
| JobList: grid, loading skeleton (8 ghost cards), empty state, pagination | ✅ Tasks 6–7 |
| Server Component page, reads searchParams, calls getJobs SSR | ✅ Task 7 |
| Meta title with count | ✅ Task 7 |
| Sort dropdown (recent / relevant / salary) | ✅ Task 4 |
| 40 seed jobs | ✅ Task 2 (8 companies × 5 jobs) |
