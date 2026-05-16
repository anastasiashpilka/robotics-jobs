# RoboJobs — Dark Theme Homepage Redesign

**Date:** 2026-05-10  
**Scope:** Dark color palette (site-wide) + homepage section redesign. Inner pages (`/jobs`, `/companies`, `/post-job`, `/alerts`) get the dark theme automatically; their layouts stay unchanged in this pass.

---

## 1. Color Palette

Force dark mode site-wide by adding `class="dark"` to the `<html>` element in `src/app/layout.tsx`. The `.dark` block in `globals.css` gets updated to match the screenshot palette (OKLCH color space):

| CSS Variable | New Value | Role |
|---|---|---|
| `--background` | `oklch(0.09 0.015 264)` | Page background — near-black, faint blue tint |
| `--card` | `oklch(0.13 0.015 264)` | Card surfaces |
| `--popover` | `oklch(0.13 0.015 264)` | Popover / dropdown surfaces |
| `--border` | `oklch(1 0 0 / 8%)` | Subtle borders |
| `--input` | `oklch(1 0 0 / 10%)` | Input field backgrounds |
| `--primary` | `oklch(0.63 0.12 222)` | Steel blue — buttons, links, accents, counts |
| `--primary-foreground` | `oklch(0.985 0 0)` | White text on blue elements |
| `--secondary` | `oklch(0.18 0.015 264)` | Tag / badge backgrounds |
| `--secondary-foreground` | `oklch(0.985 0 0)` | Text on secondary elements |
| `--muted` | `oklch(0.16 0.015 264)` | Muted surface (icon containers, etc.) |
| `--muted-foreground` | `oklch(0.52 0 0)` | Subdued / helper text |
| `--accent` | `oklch(0.16 0.015 264)` | Hover accent surfaces |
| `--accent-foreground` | `oklch(0.985 0 0)` | Text on accent |
| `--foreground` | `oklch(0.985 0 0)` | Primary text (white) |
| `--card-foreground` | `oklch(0.985 0 0)` | Card text |
| `--ring` | `oklch(0.63 0.12 222)` | Focus ring matches primary |

All other tokens (`--destructive`, `--radius`, sidebar vars, chart vars) remain unchanged.

---

## 2. Navbar (`src/components/layout/Navbar.tsx`)

### Changes
- **Logo:** Add `<Bot>` icon (Lucide) before the wordmark. "Robo" renders in primary blue, "Jobs" in white. Keep `font-bold tracking-tight`.
- **Nav links:** Update labels to `Find Jobs`, `Companies`, `Post a Job`, `Job Alerts`. Hrefs: `/jobs`, `/companies`, `/post-job`, `/alerts`.
- **Right-side CTAs:** Replace the single "Post a Job" button with:
  - `<SignInButton>` from `@clerk/nextjs` — rendered as a ghost/text link labeled "Sign In"
  - `<SignUpButton>` from `@clerk/nextjs` — rendered as a filled primary button labeled "Get Started"
- **Background:** Change opacity to `bg-background/90` for slightly more opaque backdrop.
- **Clerk conditional:** If user is already signed in, hide Sign In / Get Started and show `<UserButton>` instead.

### Clerk integration pattern
```tsx
import { SignInButton, SignUpButton, SignedIn, SignedOut, UserButton } from "@clerk/nextjs";

<SignedOut>
  <SignInButton><button>Sign In</button></SignInButton>
  <SignUpButton><Button>Get Started</Button></SignUpButton>
</SignedOut>
<SignedIn>
  <UserButton />
</SignedIn>
```

---

## 3. Hero Section (`src/components/home/HeroSection.tsx`)

### Full rework — replaces current minimal hero

**Background:** Subtle radial gradient `from-primary/10 via-background to-background` centered near the top, giving a faint blue glow behind the headline.

**Content (top to bottom):**

1. **Badge pill** — small rounded pill with sparkle/gear icon:  
   `"✦ The #1 robotics job board"` — border border-primary/30, text-primary, bg-primary/10

2. **Headline:** `Build the future of` (white) + `robotics` (blue, `text-primary`).  
   Font size: `text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight`.

3. **Subtitle:** `"Find your next role at the world's most innovative robotics companies. From autonomous vehicles to humanoid robots."`  
   `text-lg text-muted-foreground max-w-2xl`

4. **Search bar** (via existing `HeroSearchBar` — minor restyle):
   - Already has two inputs: "Job title, skill, or keyword" + "Location" — keep them
   - Update button label to "Search Jobs →" with `<ArrowRight>` icon
   - Placeholder text update: "Job title, skills, or company" (more descriptive)

5. **Popular tags row:** Update `HeroSearchBar` CHIPS array to: `ROS2 Engineer` (`/jobs?query=ROS2`), `Computer Vision` (`/jobs?tags=Computer+Vision`), `SLAM` (`/jobs?tags=SLAM`), `Motion Planning` (`/jobs?tags=Motion+Planning`), `Machine Learning` (`/jobs?tags=Machine+Learning`), `Embedded Systems` (`/jobs?tags=Embedded+Systems`), `Simulation Engineer` (`/jobs?query=Simulation`). Prepend "Popular:" muted label before the chips row.

6. **Stats row (real DB data):**  
   HeroSection must call both `getJobStats()` AND `getCompanyStats()` (already called by the removed StatsBar — move that call here).  
   Three blocks: `{jobStats.total.toLocaleString()}+ Active Jobs` · `{companyCount.toLocaleString()}+ Companies` · `{jobStats.recentlyAdded.toLocaleString()}+ Added this week`  
   Bold blue numbers (`text-primary font-bold text-4xl`), muted label text below each number. Remove `StatsBar` section from homepage since stats are now here.

### StatsBar
Delete `<StatsBar />` from `src/app/page.tsx`. The component file stays (could be used elsewhere), but is removed from the homepage composition.

---

## 4. Company Strip (new) (`src/components/home/CompanyStrip.tsx`)

New section, inserted between Hero and CategoryGrid.

- **Heading:** `"TRUSTED BY THE WORLD'S LEADING ROBOTICS COMPANIES"` — `text-xs font-semibold tracking-widest text-muted-foreground text-center`
- **Layout:** Single horizontal row of companies, centered, wrapping on small screens. Each item: company letter-avatar badge (dark rounded square, `bg-muted text-foreground font-bold`) + company name in muted text.
- **Data:** Fetched via existing `getFeaturedCompanies()` query.
- **No "View all" link** — this is a trust signal strip, not a directory link.

---

## 5. Category Grid (`src/components/home/CategoryGrid.tsx`)

### Changes to existing component
- **Section heading:** `"Explore by Category"` (was `"Browse by category"`)
- **Section subheading:** `"Find roles that match your expertise"` — `text-muted-foreground`
- **"View all categories →" link** top-right of the header row (links to `/jobs`)
- **Card style:** Add a brief 1-line description per category underneath the label. Job count rendered in `text-primary` color.
- **Card hover:** `hover:border-primary/40 hover:bg-primary/10` (slightly more visible than current)
- **Icon container:** Wrap icon in `rounded-xl bg-muted p-2.5 mb-1` (dark square box, matches screenshots)
- **Grid stays at 4 columns** on desktop, 2 on mobile

### Category descriptions to add (static, alongside existing labels)
| Category | Description |
|---|---|
| Software Engineering | ROS, middleware, real-time systems |
| Hardware / Mechanical | Actuators, mechanisms, prototyping |
| Computer Vision | Perception, object detection, depth |
| Machine Learning / AI | Deep learning, reinforcement learning |
| Research | Robotics research and PhD roles |
| Embedded Systems | Firmware, microcontrollers, RTOS |
| Operations | Program management, supply chain |
| Internships | Student and new-grad opportunities |

---

## 6. Featured Jobs (`src/components/home/FeaturedJobs.tsx`)

### Changes
- **Section heading:** `"Featured Opportunities"` (was `"Featured jobs"`)
- **Subheading:** `"Hand-picked roles from top robotics companies"` — `text-muted-foreground`
- **Grid:** Change from 3-column to **2-column** on desktop (`sm:grid-cols-2`)
- **CTA below grid:** Centered button `"Explore all jobs →"` linking to `/jobs`, styled as outlined button

### JobCard (`src/components/jobs/JobCard.tsx`)
- **Company avatar:** Update letter-avatar container to `bg-muted` (already matches) — verify the dark bg renders the initials clearly
- **Featured border:** Update to `border-primary/30 bg-primary/5` for dark mode
- **Tag chips:** `bg-secondary text-secondary-foreground border-border` (auto from theme)
- **Apply button:** Renders in `primary` blue — already correct with new theme
- **Salary:** Stays white (`text-foreground`), rendered prominently

---

## 7. Featured Companies — remove from homepage

The current `FeaturedCompanies` section (company cards grid) is **removed from homepage** to avoid duplication with the new CompanyStrip trust signal. It remains available as a component for the `/companies` page.

Remove `<FeaturedCompanies />` from `src/app/page.tsx`.

---

## 8. Two-Panel CTA (new) (`src/components/home/DualCTA.tsx`)

Replaces the current `AlertCTA` single-panel. Consists of two side-by-side cards:

**Left panel — "Never miss your dream job":**
- Icon: `<Bell>` in a `bg-muted rounded-xl p-3` container
- Heading: `"Never miss your dream job"` — `text-2xl font-bold`
- Body: `"Get personalized job alerts delivered to your inbox. Filter by skills, location, and company."`
- Email input + Subscribe button (reuse `AlertInput` component)
- Privacy disclaimer: `"By subscribing, you agree to our privacy policy. Unsubscribe anytime."` — `text-xs text-muted-foreground`

**Right panel — "Hiring robotics talent?":**
- Icon: `<Sparkles>` in `bg-muted rounded-xl p-3`
- Heading: `"Hiring robotics talent?"` — `text-2xl font-bold`
- Body: `"Reach 45,000+ robotics engineers actively looking for their next opportunity. Post your job in minutes."` — **static marketing copy, not DB-driven**
- Bullet list (with small blue dots): Targeted to robotics professionals · 30-day job posting · Featured placement available
- CTA: `"Post a Job →"` — primary blue button

Layout: `grid grid-cols-1 gap-6 lg:grid-cols-2`. Both cards: `rounded-2xl border border-border bg-card p-8`.

Remove `<AlertCTA />` from `src/app/page.tsx`, replace with `<DualCTA />`.

---

## 9. Footer (`src/components/layout/Footer.tsx`)

### Changes
- **Logo row:** Match Navbar logo style — `<Bot>` icon + "Robo**Jobs**"
- **Description:** `"The premier job board for robotics engineers. Building the future, one hire at a time."`
- **Social icons:** Add Twitter (`<Twitter>`), LinkedIn (`<Linkedin>`), GitHub (`<Github>`) icon links from Lucide (all `href="#"` placeholders for now)
- **Column headings:** Update to match screenshot — **For Candidates** · **For Employers** · **Resources** · **Company**
- **Links:**
  - For Candidates: Browse Jobs, Companies, Job Alerts, Career Resources
  - For Employers: Post a Job, Pricing, Employer Branding, Talent Search
  - Resources: Blog, Salary Guide, Interview Prep, API
  - Company: About, Contact, Privacy, Terms
- **Copyright:** `© 2026 RoboJobs. All rights reserved.` + `"Made with ♥ for robotics engineers"` right-aligned

---

## 10. Homepage Composition (`src/app/page.tsx`)

Updated section order:
```
<HeroSection />         ← reworked (includes stats)
<CompanyStrip />        ← new
<CategoryGrid />        ← restyled  
<FeaturedJobs />        ← restyled (2-col)
<DualCTA />             ← new (replaces AlertCTA)
```

Removed: `<StatsBar />`, `<FeaturedCompanies />`, `<AlertCTA />`

---

## 11. Files Changed / Created

| File | Action |
|---|---|
| `src/app/globals.css` | Update `.dark` color tokens |
| `src/app/layout.tsx` | Add `dark` class to `<html>` |
| `src/components/layout/Navbar.tsx` | Logo, nav labels, Clerk auth buttons |
| `src/components/layout/Footer.tsx` | Logo, columns, social icons |
| `src/components/home/HeroSection.tsx` | Full rework |
| `src/components/home/HeroSearchBar.tsx` | Restyle to pill/two-field layout |
| `src/components/home/CategoryGrid.tsx` | Heading, descriptions, icon container |
| `src/components/home/FeaturedJobs.tsx` | Heading, 2-col grid, CTA button |
| `src/components/jobs/JobCard.tsx` | Featured border, minor dark-mode polish |
| `src/components/home/CompanyStrip.tsx` | **New** — trust signal strip |
| `src/components/home/DualCTA.tsx` | **New** — replaces AlertCTA |
| `src/app/page.tsx` | Updated composition |

---

## Out of Scope

- Inner pages (`/jobs`, `/companies`, `/post-job`, `/alerts`, `/jobs/[slug]`, `/companies/[slug]`) — get dark theme automatically, layout unchanged
- Email templates
- Admin page
- Actual Clerk configuration / sign-up flow (buttons are wired but Clerk env vars are assumed configured)
- Pricing, Blog, Salary Guide, Interview Prep pages (footer links are placeholders)
