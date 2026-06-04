import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { jobs } from "@/lib/db/schema";
import { and, eq, ilike, or, sql } from "drizzle-orm";

export interface LocationSuggestion {
  label: string;
  value: string;
  count: number;
  type: "country" | "city" | "remote";
}

// Maps ISO-2 codes and common suffixes found in stored location strings to full country names
const KNOWN_COUNTRIES = new Set([
  "United States", "United Kingdom", "Germany", "France", "Netherlands",
  "Canada", "Australia", "India", "Singapore", "Poland", "Italy", "Austria",
  "Brazil", "New Zealand", "South Africa", "Mexico", "Sweden", "Spain",
  "Switzerland", "Belgium", "Norway", "Denmark", "Finland", "Czech Republic",
  "Japan", "South Korea", "China", "Israel", "Ukraine", "Portugal", "Romania",
  "Hungary", "Greece", "Turkey", "United Arab Emirates", "Saudi Arabia",
  "Russia", "Ireland", "Estonia", "Latvia", "Lithuania", "Slovakia",
  "Croatia", "Slovenia", "Bulgaria", "Serbia", "Argentina", "Chile",
  "Colombia", "Egypt", "Kenya", "Nigeria", "Pakistan", "Bangladesh",
  "Vietnam", "Thailand", "Malaysia", "Indonesia", "Philippines",
]);

function extractCountry(location: string): string | null {
  const parts = location.split(",").map((p) => p.trim());
  const last = parts[parts.length - 1];
  if (parts.length >= 2 && KNOWN_COUNTRIES.has(last)) return last;
  if (parts.length === 1 && KNOWN_COUNTRIES.has(location)) return location;
  return null;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() ?? "";
  const jobQuery = searchParams.get("query")?.trim() ?? "";

  if (!q) return NextResponse.json([]);

  const conditions = [
    eq(jobs.isActive, true),
    ilike(jobs.location, `%${q}%`),
  ];

  if (jobQuery) {
    conditions.push(
      or(
        ilike(jobs.title, `%${jobQuery}%`),
        ilike(jobs.description, `%${jobQuery}%`)
      )!
    );
  }

  const rows = await db
    .select({
      location: jobs.location,
      count: sql<number>`cast(count(*) as int)`,
    })
    .from(jobs)
    .where(and(...conditions))
    .groupBy(jobs.location)
    .orderBy(sql`count(*) desc`)
    .limit(30);

  const suggestions = buildSuggestions(
    rows.filter((r): r is { location: string; count: number } => r.location !== null),
    q
  );

  return NextResponse.json(suggestions, {
    headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
  });
}

function buildSuggestions(
  rows: { location: string; count: number }[],
  q: string
): LocationSuggestion[] {
  const ql = q.toLowerCase();

  // Remote is special-cased first
  const remoteTotal = rows
    .filter((r) => r.location.toLowerCase().includes("remote"))
    .reduce((s, r) => s + r.count, 0);

  // Aggregate country-level counts
  const countryMap = new Map<string, number>();
  for (const { location, count } of rows) {
    const country = extractCountry(location);
    if (country) {
      countryMap.set(country, (countryMap.get(country) ?? 0) + count);
    }
  }

  const result: LocationSuggestion[] = [];

  // 1. "Remote" virtual suggestion if relevant
  if ("remote".includes(ql) && remoteTotal > 0) {
    result.push({ label: "Remote", value: "Remote", count: remoteTotal, type: "remote" });
  }

  // 2. Country-level suggestions (sorted by count)
  const countryItems = Array.from(countryMap.entries())
    .filter(([name]) => name.toLowerCase().includes(ql))
    .sort((a, b) => b[1] - a[1])
    .map(([name, count]) => ({
      label: name,
      value: name,
      count,
      type: "country" as const,
    }));
  result.push(...countryItems);

  // 3. City-level suggestions (excluding pure country names and remote)
  const seen = new Set(result.map((r) => r.value.toLowerCase()));
  for (const { location, count } of rows) {
    const locL = location.toLowerCase();
    if (locL.includes("remote")) continue;
    if (seen.has(locL)) continue;
    seen.add(locL);
    const country = extractCountry(location);
    // Don't repeat a pure-country entry
    if (country && country.toLowerCase() === locL) continue;
    result.push({ label: location, value: location, count, type: "city" });
  }

  return result.slice(0, 8);
}
