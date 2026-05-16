# RoboJobs Dark Theme Homepage Redesign — Implementation Plan

**Goal:** Apply a professional dark color palette site-wide and redesign all homepage sections to match the screenshot mockups.

**Architecture:** Force dark mode via `class="dark"` on `<html>`. Replace `.dark {}` CSS custom properties in `globals.css`. Redesign homepage components in dependency order: colors → shared layout → new/updated homepage sections → page composition. No new API routes or DB queries needed — all data uses existing query functions.

**Tech Stack:** Next.js 15 App Router, TypeScript, Tailwind CSS v4, shadcn/ui, Clerk (`@clerk/nextjs`), Lucide React, Drizzle ORM / Neon Postgres

---

## File Map

| File | Action | Responsibility |
|---|---|---|
| `src/app/globals.css` | Modify | Replace `.dark {}` color tokens |
| `src/app/layout.tsx` | Modify | Add `dark` class to `<html>` |
| `src/components/layout/Navbar.tsx` | Modify | New logo, nav labels, Clerk auth buttons |
| `src/components/layout/Footer.tsx` | Modify | 4-col layout, social icons, new links |
| `src/components/home/CompanyStrip.tsx` | Create | Trust-signal company logo strip |
| `src/components/home/DualCTA.tsx` | Create | Two-panel CTA (alerts + employer) |
| `src/components/home/HeroSearchBar.tsx` | Modify | Expanded chips, "Search Jobs →" button |
| `src/components/home/HeroSection.tsx` | Modify | Badge, new headline, stats from DB |
| `src/components/home/CategoryGrid.tsx` | Modify | New heading, descriptions, icon containers |
| `src/components/home/FeaturedJobs.tsx` | Modify | New heading, 2-col grid, bottom CTA |
| `src/components/jobs/JobCard.tsx` | Modify | Featured border polish for dark mode |
| `src/app/page.tsx` | Modify | New section composition |

---

## Task 1: Update dark color palette

**Files:**
- Modify: `src/app/globals.css:86-118`

- [ ] **Replace the `.dark {}` block** with the new palette. Open `src/app/globals.css` and replace lines 86–118 (the entire `.dark { ... }` block) with:

```css
.dark {
  --background: oklch(0.09 0.015 264);
  --foreground: oklch(0.985 0 0);
  --card: oklch(0.13 0.015 264);
  --card-foreground: oklch(0.985 0 0);
  --popover: oklch(0.13 0.015 264);
  --popover-foreground: oklch(0.985 0 0);
  --primary: oklch(0.63 0.12 222);
  --primary-foreground: oklch(0.985 0 0);
  --secondary: oklch(0.18 0.015 264);
  --secondary-foreground: oklch(0.985 0 0);
  --muted: oklch(0.16 0.015 264);
  --muted-foreground: oklch(0.52 0 0);
  --accent: oklch(0.16 0.015 264);
  --accent-foreground: oklch(0.985 0 0);
  --destructive: oklch(0.704 0.191 22.216);
  --border: oklch(1 0 0 / 8%);
  --input: oklch(1 0 0 / 10%);
  --ring: oklch(0.63 0.12 222);
  --chart-1: oklch(0.87 0 0);
  --chart-2: oklch(0.556 0 0);
  --chart-3: oklch(0.439 0 0);
  --chart-4: oklch(0.371 0 0);
  --chart-5: oklch(0.269 0 0);
  --sidebar: oklch(0.13 0.015 264);
  --sidebar-foreground: oklch(0.985 0 0);
  --sidebar-primary: oklch(0.63 0.12 222);
  --sidebar-primary-foreground: oklch(0.985 0 0);
  --sidebar-accent: oklch(0.16 0.015 264);
  --sidebar-accent-foreground: oklch(0.985 0 0);
  --sidebar-border: oklch(1 0 0 / 8%);
  --sidebar-ring: oklch(0.63 0.12 222);
}
```

- [ ] **Run lint**

```bash
cd /Users/anastasia/robotics-jobs && npm run lint
```

Expected: no errors.

---

## Task 2: Force dark mode site-wide

**Files:**
- Modify: `src/app/layout.tsx:33`

- [ ] **Add `dark` class to `<html>`** — change line 33 from:

```tsx
<html lang="en" className={`${geist.variable} h-full antialiased`}>
```

to:

```tsx
<html lang="en" className={`${geist.variable} h-full antialiased dark`}>
```

- [ ] **Run lint**

```bash
npm run lint
```

Expected: no errors.

- [ ] **Verify in browser** — run `npm run dev`, open `http://localhost:3000`. The page should now have a dark background. It will look rough until all components are updated — that's expected.

---

## Task 3: Update Navbar

**Files:**
- Modify: `src/components/layout/Navbar.tsx`

- [ ] **Overwrite `Navbar.tsx`** with the complete new version:

```tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Menu, Bot } from "lucide-react";
import { clsx } from "clsx";
import {
  SignInButton,
  SignUpButton,
  SignedIn,
  SignedOut,
  UserButton,
} from "@clerk/nextjs";

const navLinks = [
  { href: "/jobs", label: "Find Jobs" },
  { href: "/companies", label: "Companies" },
  { href: "/post-job", label: "Post a Job" },
  { href: "/alerts", label: "Job Alerts" },
];

export default function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/60 bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2">
          <Bot className="h-6 w-6 text-primary" />
          <span className="text-xl font-bold tracking-tight">
            <span className="text-primary">Robo</span>
            <span className="text-foreground">Jobs</span>
          </span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-6 md:flex">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={clsx(
                "text-sm font-medium transition-colors hover:text-primary",
                pathname.startsWith(link.href)
                  ? "text-primary"
                  : "text-muted-foreground"
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Desktop CTAs */}
        <div className="hidden items-center gap-3 md:flex">
          <SignedOut>
            <SignInButton>
              <button className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
                Sign In
              </button>
            </SignInButton>
            <SignUpButton>
              <Button size="sm">Get Started</Button>
            </SignUpButton>
          </SignedOut>
          <SignedIn>
            <UserButton />
          </SignedIn>
        </div>

        {/* Mobile menu */}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger
            render={<Button variant="ghost" size="icon" className="md:hidden" />}
          >
            <Menu className="h-5 w-5" />
          </SheetTrigger>
          <SheetContent side="right" className="w-72">
            <nav className="mt-8 flex flex-col gap-4">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className={clsx(
                    "text-base font-medium transition-colors hover:text-primary",
                    pathname.startsWith(link.href)
                      ? "text-primary"
                      : "text-muted-foreground"
                  )}
                >
                  {link.label}
                </Link>
              ))}
              <SignedOut>
                <SignUpButton>
                  <Button className="mt-4" onClick={() => setOpen(false)}>
                    Get Started
                  </Button>
                </SignUpButton>
              </SignedOut>
              <SignedIn>
                <div className="mt-4">
                  <UserButton />
                </div>
              </SignedIn>
            </nav>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
```

- [ ] **Run lint**

```bash
npm run lint
```

Expected: no errors. If Clerk is not installed, run `npm install @clerk/nextjs` first.

---

## Task 4: Update Footer

**Files:**
- Modify: `src/components/layout/Footer.tsx`

- [ ] **Overwrite `Footer.tsx`** with the complete new version:

```tsx
import Link from "next/link";
import { Bot, Twitter, Linkedin, Github } from "lucide-react";
import { Separator } from "@/components/ui/separator";

export default function Footer() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-2 gap-8 lg:grid-cols-5">
          {/* Brand column — spans 2 cols on mobile, 1 on desktop */}
          <div className="col-span-2 lg:col-span-1">
            <Link href="/" className="flex items-center gap-2">
              <Bot className="h-5 w-5 text-primary" />
              <span className="text-lg font-bold tracking-tight">
                <span className="text-primary">Robo</span>
                <span className="text-foreground">Jobs</span>
              </span>
            </Link>
            <p className="mt-3 text-sm text-muted-foreground">
              The premier job board for robotics engineers. Building the future,
              one hire at a time.
            </p>
            <div className="mt-4 flex gap-3">
              <a
                href="#"
                aria-label="Twitter"
                className="text-muted-foreground transition-colors hover:text-foreground"
              >
                <Twitter className="h-4 w-4" />
              </a>
              <a
                href="#"
                aria-label="LinkedIn"
                className="text-muted-foreground transition-colors hover:text-foreground"
              >
                <Linkedin className="h-4 w-4" />
              </a>
              <a
                href="#"
                aria-label="GitHub"
                className="text-muted-foreground transition-colors hover:text-foreground"
              >
                <Github className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* For Candidates */}
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              For Candidates
            </h3>
            <ul className="mt-3 space-y-2">
              {[
                { href: "/jobs", label: "Browse Jobs" },
                { href: "/companies", label: "Companies" },
                { href: "/alerts", label: "Job Alerts" },
                { href: "/", label: "Career Resources" },
              ].map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* For Employers */}
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              For Employers
            </h3>
            <ul className="mt-3 space-y-2">
              {[
                { href: "/post-job", label: "Post a Job" },
                { href: "/", label: "Pricing" },
                { href: "/", label: "Employer Branding" },
                { href: "/", label: "Talent Search" },
              ].map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Resources */}
          <div>
            <h3 className="text-sm font-semibold text-foreground">Resources</h3>
            <ul className="mt-3 space-y-2">
              {[
                { href: "/", label: "Blog" },
                { href: "/", label: "Salary Guide" },
                { href: "/", label: "Interview Prep" },
                { href: "/", label: "API" },
              ].map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company */}
          <div>
            <h3 className="text-sm font-semibold text-foreground">Company</h3>
            <ul className="mt-3 space-y-2">
              {[
                { href: "/", label: "About" },
                { href: "/", label: "Contact" },
                { href: "/", label: "Privacy" },
                { href: "/", label: "Terms" },
              ].map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <Separator className="my-8" />

        <div className="flex flex-col items-center justify-between gap-2 text-xs text-muted-foreground sm:flex-row">
          <p>© 2026 RoboJobs. All rights reserved.</p>
          <p>Made with ♥ for robotics engineers</p>
        </div>
      </div>
    </footer>
  );
}
```

- [ ] **Run lint**

```bash
npm run lint
```

Expected: no errors.

---

## Task 5: Create CompanyStrip component

**Files:**
- Create: `src/components/home/CompanyStrip.tsx`

- [ ] **Create `CompanyStrip.tsx`**:

```tsx
import { getFeaturedCompanies } from "@/lib/queries/companies";

export default async function CompanyStrip() {
  const companies = await getFeaturedCompanies();

  if (companies.length === 0) return null;

  return (
    <section className="border-b border-border py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <p className="mb-6 text-center text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          Trusted by the world&apos;s leading robotics companies
        </p>
        <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-4">
          {companies.map((company) => {
            const initials = company.name
              .split(" ")
              .map((w) => w[0])
              .join("")
              .slice(0, 2)
              .toUpperCase();
            return (
              <div key={company.id} className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted text-xs font-bold text-foreground">
                  {initials}
                </div>
                <span className="text-sm text-muted-foreground">
                  {company.name}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
```

- [ ] **Run lint**

```bash
npm run lint
```

Expected: no errors.

---

## Task 6: Create DualCTA component

**Files:**
- Create: `src/components/home/DualCTA.tsx`

- [ ] **Create `DualCTA.tsx`**:

```tsx
import { Bell, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import AlertInput from "./AlertInput";

export default function DualCTA() {
  return (
    <section className="border-t border-border py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Left: Job alerts */}
          <div className="rounded-2xl border border-border bg-card p-8">
            <div className="mb-4 inline-flex rounded-xl bg-muted p-3">
              <Bell className="h-6 w-6 text-primary" />
            </div>
            <h2 className="mb-2 text-2xl font-bold">Never miss your dream job</h2>
            <p className="mb-6 text-muted-foreground">
              Get personalized job alerts delivered to your inbox. Filter by
              skills, location, and company.
            </p>
            <AlertInput />
            <p className="mt-3 text-xs text-muted-foreground">
              By subscribing, you agree to our privacy policy. Unsubscribe
              anytime.
            </p>
          </div>

          {/* Right: Employer CTA */}
          <div className="rounded-2xl border border-border bg-card p-8">
            <div className="mb-4 inline-flex rounded-xl bg-muted p-3">
              <Sparkles className="h-6 w-6 text-primary" />
            </div>
            <h2 className="mb-2 text-2xl font-bold">Hiring robotics talent?</h2>
            <p className="mb-6 text-muted-foreground">
              Reach 45,000+ robotics engineers actively looking for their next
              opportunity. Post your job in minutes.
            </p>
            <ul className="mb-8 space-y-2.5">
              {[
                "Targeted to robotics professionals",
                "30-day job posting",
                "Featured placement available",
              ].map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-2 text-sm text-muted-foreground"
                >
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                  {item}
                </li>
              ))}
            </ul>
            <Button render={<Link href="/post-job" />}>Post a Job →</Button>
          </div>
        </div>
      </div>
    </section>
  );
}
```

- [ ] **Run lint**

```bash
npm run lint
```

Expected: no errors.

---

## Task 7: Update HeroSearchBar

**Files:**
- Modify: `src/components/home/HeroSearchBar.tsx`

- [ ] **Overwrite `HeroSearchBar.tsx`** with the updated version (expanded chips, "Search Jobs →" button, "Popular:" label):

```tsx
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Search, MapPin, ArrowRight } from "lucide-react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const CHIPS = [
  { label: "ROS2 Engineer", href: "/jobs?query=ROS2" },
  { label: "Computer Vision", href: "/jobs?tags=Computer+Vision" },
  { label: "SLAM", href: "/jobs?tags=SLAM" },
  { label: "Motion Planning", href: "/jobs?tags=Motion+Planning" },
  { label: "Machine Learning", href: "/jobs?tags=Machine+Learning" },
  { label: "Embedded Systems", href: "/jobs?tags=Embedded+Systems" },
  { label: "Simulation Engineer", href: "/jobs?query=Simulation" },
];

export default function HeroSearchBar() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!query && !location) return;
    const params = new URLSearchParams();
    if (query) params.set("query", query);
    if (location) params.set("location", location);
    router.push(`/jobs?${params.toString()}`);
  }

  return (
    <div className="w-full max-w-2xl">
      <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Job title, skills, or company"
            placeholder="Job title, skills, or company"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="relative flex-1">
          <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Location"
            placeholder="Location (optional)"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="pl-9"
          />
        </div>
        <Button type="submit" className="gap-1.5">
          Search Jobs <ArrowRight className="h-4 w-4" />
        </Button>
      </form>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted-foreground">Popular:</span>
        {CHIPS.map((chip) => (
          <Link
            key={chip.label}
            href={chip.href}
            className="rounded-full border border-border bg-muted px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
          >
            {chip.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Run lint**

```bash
npm run lint
```

Expected: no errors.

---

## Task 8: Rework HeroSection

**Files:**
- Modify: `src/components/home/HeroSection.tsx`

- [ ] **Overwrite `HeroSection.tsx`** with the full new version (badge pill, new headline, DB-driven stats):

```tsx
import { Sparkles } from "lucide-react";
import { getJobStats } from "@/lib/queries/jobs";
import { getCompanyStats } from "@/lib/queries/companies";
import HeroSearchBar from "./HeroSearchBar";

export default async function HeroSection() {
  const [stats, companyCount] = await Promise.all([
    getJobStats(),
    getCompanyStats(),
  ]);

  return (
    <section className="relative overflow-hidden border-b border-border py-24">
      {/* Subtle background glow */}
      <div className="pointer-events-none absolute inset-0 flex items-start justify-center">
        <div className="h-96 w-96 rounded-full bg-primary/10 blur-3xl" />
      </div>

      <div className="relative mx-auto flex max-w-7xl flex-col items-center gap-8 px-4 text-center sm:px-6">
        {/* Badge pill */}
        <div className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
          <Sparkles className="h-3 w-3" />
          The #1 robotics job board
        </div>

        {/* Headline */}
        <div className="space-y-3">
          <h1 className="text-5xl font-bold tracking-tight sm:text-6xl lg:text-7xl">
            Build the future of{" "}
            <span className="text-primary">robotics</span>
          </h1>
          <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
            Find your next role at the world&apos;s most innovative robotics
            companies. From autonomous vehicles to humanoid robots.
          </p>
        </div>

        {/* Search bar */}
        <HeroSearchBar />

        {/* Stats */}
        <div className="flex flex-wrap items-center justify-center gap-10 pt-2">
          <div className="text-center">
            <p className="text-4xl font-bold text-primary">
              {stats.total.toLocaleString()}+
            </p>
            <p className="mt-1 text-sm text-muted-foreground">Active Jobs</p>
          </div>
          <div className="text-center">
            <p className="text-4xl font-bold text-primary">
              {companyCount.toLocaleString()}+
            </p>
            <p className="mt-1 text-sm text-muted-foreground">Companies</p>
          </div>
          <div className="text-center">
            <p className="text-4xl font-bold text-primary">
              {stats.recentlyAdded.toLocaleString()}+
            </p>
            <p className="mt-1 text-sm text-muted-foreground">Added this week</p>
          </div>
        </div>
      </div>
    </section>
  );
}
```

- [ ] **Run lint**

```bash
npm run lint
```

Expected: no errors.

---

## Task 9: Restyle CategoryGrid

**Files:**
- Modify: `src/components/home/CategoryGrid.tsx`

- [ ] **Overwrite `CategoryGrid.tsx`** with the restyled version (new heading, descriptions, icon containers, blue counts):

```tsx
import Link from "next/link";
import {
  Code2,
  Settings,
  Eye,
  Brain,
  FlaskConical,
  Cpu,
  Building2,
  GraduationCap,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { getHomepageCategoryCounts } from "@/lib/queries/jobs";

const CATEGORIES = [
  {
    label: "Software Engineering",
    description: "ROS, middleware, real-time systems",
    icon: Code2,
    key: "software",
    href: "/jobs?category=software",
  },
  {
    label: "Hardware / Mechanical",
    description: "Actuators, mechanisms, prototyping",
    icon: Settings,
    key: "hardware",
    href: "/jobs?category=hardware",
  },
  {
    label: "Computer Vision",
    description: "Perception, object detection, depth",
    icon: Eye,
    key: "vision",
    href: "/jobs?tags=Computer+Vision",
  },
  {
    label: "Machine Learning / AI",
    description: "Deep learning, reinforcement learning",
    icon: Brain,
    key: "ml",
    href: "/jobs?tags=Machine+Learning",
  },
  {
    label: "Research",
    description: "Robotics research and PhD roles",
    icon: FlaskConical,
    key: "research",
    href: "/jobs?category=research",
  },
  {
    label: "Embedded Systems",
    description: "Firmware, microcontrollers, RTOS",
    icon: Cpu,
    key: "embedded",
    href: "/jobs?tags=Embedded+Systems",
  },
  {
    label: "Operations",
    description: "Program management, supply chain",
    icon: Building2,
    key: "operations",
    href: "/jobs?category=operations",
  },
  {
    label: "Internships",
    description: "Student and new-grad opportunities",
    icon: GraduationCap,
    key: "internships",
    href: "/jobs?employmentType=internship",
  },
] as const;

export default async function CategoryGrid() {
  const counts = await getHomepageCategoryCounts();

  return (
    <section className="border-b border-border py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">Explore by Category</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Find roles that match your expertise
            </p>
          </div>
          <Link href="/jobs" className="text-sm text-primary hover:underline">
            View all categories →
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {CATEGORIES.map(({ label, description, icon: Icon, key, href }) => (
            <Link key={key} href={href}>
              <Card className="flex h-full flex-col gap-3 p-5 transition-colors hover:border-primary/40 hover:bg-primary/10">
                <div className="inline-flex rounded-xl bg-muted p-2.5">
                  <Icon className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="font-semibold leading-tight">{label}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {description}
                  </p>
                  <p className="mt-2 text-sm font-medium text-primary">
                    {(counts[key] ?? 0).toLocaleString()} open positions
                  </p>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
```

- [ ] **Run lint**

```bash
npm run lint
```

Expected: no errors.

---

## Task 10: Restyle FeaturedJobs + polish JobCard

**Files:**
- Modify: `src/components/home/FeaturedJobs.tsx`
- Modify: `src/components/jobs/JobCard.tsx:19-24` (featured border only)

- [ ] **Overwrite `FeaturedJobs.tsx`** (new heading, 2-col grid, bottom CTA):

```tsx
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import JobCard from "@/components/jobs/JobCard";
import { getFeaturedJobs } from "@/lib/queries/jobs";

export default async function FeaturedJobs() {
  const featured = await getFeaturedJobs(6);

  if (featured.length === 0) return null;

  return (
    <section className="border-b border-border py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">Featured Opportunities</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Hand-picked roles from top robotics companies
            </p>
          </div>
          <Link
            href="/jobs"
            className="flex items-center gap-1 text-sm text-primary hover:underline"
          >
            View all jobs <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="-mx-4 flex gap-4 overflow-x-auto px-4 pb-4 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0">
          {featured.map((item) => (
            <div key={item.job.id} className="w-72 shrink-0 sm:w-auto">
              <JobCard data={item} />
            </div>
          ))}
        </div>
        <div className="mt-8 flex justify-center">
          <Button variant="outline" render={<Link href="/jobs" />}>
            Explore all jobs <ArrowRight className="ml-1.5 h-4 w-4" />
          </Button>
        </div>
      </div>
    </section>
  );
}
```

- [ ] **Update featured job border in `JobCard.tsx`** — change line 20–23 from:

```tsx
className={cn(
  "p-5 transition-shadow hover:shadow-md",
  job.isFeatured && "border-primary/40 bg-primary/[0.02]"
)}
```

to:

```tsx
className={cn(
  "p-5 transition-shadow hover:shadow-lg hover:shadow-primary/5",
  job.isFeatured && "border-primary/30 bg-primary/5"
)}
```

- [ ] **Run lint**

```bash
npm run lint
```

Expected: no errors.

---

## Task 11: Update homepage composition

**Files:**
- Modify: `src/app/page.tsx`

- [ ] **Overwrite `page.tsx`** with the new section order (remove StatsBar, FeaturedCompanies, AlertCTA; add CompanyStrip and DualCTA):

```tsx
import type { Metadata } from "next";
import HeroSection from "@/components/home/HeroSection";
import CompanyStrip from "@/components/home/CompanyStrip";
import CategoryGrid from "@/components/home/CategoryGrid";
import FeaturedJobs from "@/components/home/FeaturedJobs";
import DualCTA from "@/components/home/DualCTA";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "RoboJobs — Find your next robotics job",
  description:
    "Browse open positions at leading robotics companies. Filter by role, skills, location, and more.",
};

export default function HomePage() {
  return (
    <main>
      <HeroSection />
      <CompanyStrip />
      <CategoryGrid />
      <FeaturedJobs />
      <DualCTA />
    </main>
  );
}
```

- [ ] **Run lint**

```bash
npm run lint
```

Expected: no errors.

- [ ] **Run build to confirm no TypeScript errors**

```bash
npm run build
```

Expected: build completes with no type errors or import errors. Fix any issues before declaring done.

- [ ] **Final visual check** — open `http://localhost:3000` with `npm run dev` and verify:
  - Dark near-black background everywhere
  - Steel-blue accents on buttons, links, counts, badge pill
  - Navbar: Bot icon + RoboJobs logo + 4 nav links + Sign In + Get Started
  - Hero: badge pill + "Build the future of robotics" headline + search bar + popular chips + stats row
  - Company strip: "TRUSTED BY..." heading + company badges
  - Category grid: 4×2 cards with icon in dark box + description + blue job count
  - Featured Opportunities: 2-column job cards + "Explore all jobs" button
  - DualCTA: two side-by-side cards (alerts + employer)
  - Footer: 5 columns + social icons + copyright row

---

## Self-Review

**Spec coverage:**
- ✅ Color palette (Task 1)
- ✅ Dark mode forced (Task 2)
- ✅ Navbar: logo, nav links, Clerk auth (Task 3)
- ✅ Footer: 4 cols, social icons, new links (Task 4)
- ✅ CompanyStrip (Task 5)
- ✅ DualCTA — alerts + employer panels (Task 6)
- ✅ HeroSearchBar: chips, "Search Jobs →" (Task 7)
- ✅ HeroSection: badge, headline, real stats from both queries (Task 8)
- ✅ CategoryGrid: new heading, descriptions, icon containers (Task 9)
- ✅ FeaturedJobs: 2-col, new heading, bottom CTA; JobCard featured border (Task 10)
- ✅ page.tsx composition (Task 11)
- ✅ StatsBar, FeaturedCompanies, AlertCTA removed from homepage (Task 11)

**No placeholders:** All code steps contain complete implementations. Social icon hrefs are `#` intentionally (no real pages exist yet, noted in spec).

**Type consistency:** `getCompanyStats()` is imported from `@/lib/queries/companies` in Task 8 (same import path used by the now-removed `StatsBar`). `getFeaturedCompanies()` used in Task 5 (same as the removed `FeaturedCompanies` component).
