import {
  pgTable,
  uuid,
  text,
  boolean,
  integer,
  timestamp,
  index,
  primaryKey,
} from "drizzle-orm/pg-core";
import type { AdapterAccountType } from "@auth/core/adapters";

export const companies = pgTable(
  "companies",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    logoUrl: text("logo_url"),
    website: text("website"),
    description: text("description"),
    headquarters: text("headquarters"),
    sizeRange: text("size_range"), // "1-50" | "51-200" | "201-1000" | "1000+"
    foundedYear: integer("founded_year"),
    // ["autonomous-vehicles","industrial","medical","humanoid","drone","consumer"]
    categories: text("categories").array(),
    isFeatured: boolean("is_featured").default(false),
    greenhouseSlug: text("greenhouse_slug"),
    leverSlug: text("lever_slug"),
    ashbySlug: text("ashby_slug"),
    createdAt: timestamp("created_at").defaultNow(),
  },
  (t) => [index("companies_slug_idx").on(t.slug)]
);

export const jobs = pgTable(
  "jobs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    companyId: uuid("company_id").references(() => companies.id, {
      onDelete: "cascade",
    }),
    description: text("description"),
    location: text("location"),
    isRemote: boolean("is_remote").default(false),
    salaryMin: integer("salary_min"),
    salaryMax: integer("salary_max"),
    currency: text("currency").default("USD"),
    // "intern" | "junior" | "mid" | "senior" | "lead" | "staff"
    experienceLevel: text("experience_level"),
    // "full-time" | "part-time" | "contract" | "internship"
    employmentType: text("employment_type"),
    // ["software","hardware","research","operations","design"]
    categories: text("categories").array(),
    // ["ROS2","C++","Python","SLAM","Computer Vision","ML/AI","Embedded",...]
    tags: text("tags").array(),
    // "direct" | "greenhouse" | "lever" | "ashby" | "jsearch" | "adzuna"
    source: text("source").default("direct"),
    sourceUrl: text("source_url"),
    externalId: text("external_id"),
    applyUrl: text("apply_url").notNull(),
    isActive: boolean("is_active").default(true),
    isFeatured: boolean("is_featured").default(false),
    postedAt: timestamp("posted_at").defaultNow(),
    expiresAt: timestamp("expires_at"),
    viewsCount: integer("views_count").default(0),
  },
  (t) => [
    index("jobs_active_posted_idx").on(t.isActive, t.postedAt),
    index("jobs_company_idx").on(t.companyId),
    index("jobs_experience_idx").on(t.experienceLevel),
    index("jobs_remote_idx").on(t.isRemote),
    index("jobs_slug_idx").on(t.slug),
  ]
);

export const jobAlerts = pgTable("job_alerts", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull(),
  // { query, remote, experienceLevel[], tags[], employmentType[] }
  filters: text("filters").notNull().default("{}"),
  frequency: text("frequency").default("weekly"), // "daily" | "weekly"
  isVerified: boolean("is_verified").default(false),
  verificationToken: text("verification_token").unique(),
  lastSentAt: timestamp("last_sent_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// ── Auth tables (Auth.js / next-auth) ────────────────────────────────────────

export const users = pgTable("user", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text("name"),
  email: text("email").unique(),
  emailVerified: timestamp("emailVerified", { mode: "date" }),
  image: text("image"),
  password: text("password"), // null for OAuth-only accounts
});

export const accounts = pgTable(
  "account",
  {
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").$type<AdapterAccountType>().notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("providerAccountId").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (t) => [primaryKey({ columns: [t.provider, t.providerAccountId] })]
);

export const sessions = pgTable("session", {
  sessionToken: text("sessionToken").primaryKey(),
  userId: text("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { mode: "date" }).notNull(),
});

export const verificationTokens = pgTable(
  "verificationToken",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires", { mode: "date" }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.identifier, t.token] })]
);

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

// ─────────────────────────────────────────────────────────────────────────────

export type Company = typeof companies.$inferSelect;
export type NewCompany = typeof companies.$inferInsert;
export type Job = typeof jobs.$inferSelect;
export type NewJob = typeof jobs.$inferInsert;
export type JobAlert = typeof jobAlerts.$inferSelect;
