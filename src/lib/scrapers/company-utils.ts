import slugify from "slugify";
import { db } from "@/lib/db";
import { companies } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

function domainFromUrl(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

function guessLogoUrl(website: string | null | undefined, name: string): string | null {
  if (website) {
    const domain = domainFromUrl(website);
    if (domain) return `https://t0.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://${domain}&size=128`;
  }
  // Fallback: guess domain from company name
  const guess = slugify(name, { lower: true, strict: true }).replace(/-/g, "") + ".com";
  return `https://t0.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://${guess}&size=128`;
}

function makeUniqueSlug(base: string, suffix: number): string {
  return suffix === 0 ? base : `${base}-${suffix}`;
}

/**
 * Returns the id of an existing company matching the name, or creates a new
 * one from the data available in the job API response.
 */
export async function upsertCompanyFromJob(opts: {
  name: string;
  website?: string | null;
  logoUrl?: string | null;
  headquarters?: string | null;
}): Promise<string> {
  const { name, website, logoUrl: rawLogoUrl, headquarters } = opts;
  if (!name?.trim()) throw new Error("Company name required");

  const baseSlug = slugify(name.trim(), { lower: true, strict: true });

  // Try exact name match first (case-insensitive via slug)
  const bySlug = await db
    .select({ id: companies.id })
    .from(companies)
    .where(eq(companies.slug, baseSlug))
    .limit(1);

  if (bySlug[0]) return bySlug[0].id;

  // No match — insert a new company record
  const logoUrl = rawLogoUrl ?? guessLogoUrl(website ?? null, name);

  // Handle potential slug collision by appending a counter
  let slug = baseSlug;
  let suffix = 0;
  while (true) {
    const conflict = await db
      .select({ id: companies.id })
      .from(companies)
      .where(eq(companies.slug, slug))
      .limit(1);
    if (!conflict[0]) break;
    suffix++;
    slug = makeUniqueSlug(baseSlug, suffix);
  }

  const [inserted] = await db
    .insert(companies)
    .values({
      name: name.trim(),
      slug,
      logoUrl,
      website: website ?? null,
      headquarters: headquarters ?? null,
      isFeatured: false,
    })
    .returning({ id: companies.id });

  return inserted.id;
}
