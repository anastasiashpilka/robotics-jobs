import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { companies } from "@/lib/db/schema";
import { sql } from "drizzle-orm";
import { scrapeGreenhouse } from "@/lib/scrapers/greenhouse";
import { scrapeLever } from "@/lib/scrapers/lever";
import { scrapeAshby } from "@/lib/scrapers/ashby";
import { scrapeJSearch } from "@/lib/scrapers/jsearch";
import { scrapeAdzuna } from "@/lib/scrapers/adzuna";
import { startSyncLog, finishSyncLog } from "@/lib/queries/sync-logs";

function isAuthorized(req: Request): boolean {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) return false;

  const authHeader = req.headers.get("authorization");
  if (authHeader === `Bearer ${cronSecret}`) return true;

  const url = new URL(req.url);
  if (url.searchParams.get("secret") === cronSecret) return true;

  return false;
}

async function getCompanyCount(): Promise<number> {
  const [row] = await db
    .select({ count: sql<number>`cast(count(*) as int)` })
    .from(companies);
  return row?.count ?? 0;
}

export async function GET(req: Request) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  console.log("[sync] Starting job sync...");
  const startedAt = Date.now();
  const companiesBefore = await getCompanyCount();

  async function runWithLog<T extends { added: number; updated: number }>(
    source: string,
    fn: () => Promise<T>
  ): Promise<PromiseSettledResult<T>> {
    const logId = await startSyncLog(source);
    try {
      const result = await fn();
      await finishSyncLog(logId, {
        jobsAdded: result.added,
        jobsUpdated: result.updated,
        jobsSkipped: 0,
      });
      return { status: "fulfilled", value: result };
    } catch (err) {
      await finishSyncLog(logId, {
        jobsAdded: 0,
        jobsUpdated: 0,
        jobsSkipped: 0,
        error: String(err),
      });
      return { status: "rejected", reason: err };
    }
  }

  // ATS scrapers in parallel (each queries its own company list)
  const [greenhouse, lever, ashby] = await Promise.all([
    runWithLog("greenhouse", scrapeGreenhouse),
    runWithLog("lever", scrapeLever),
    runWithLog("ashby", scrapeAshby),
  ]);

  // Broad job-board scrapers — run after ATS so company matching happens first
  const [jsearch, adzuna] = await Promise.all([
    runWithLog("jsearch", scrapeJSearch),
    runWithLog("adzuna", scrapeAdzuna),
  ]);

  const companiesAfter = await getCompanyCount();

  function val<T>(r: PromiseSettledResult<T>): T | { error: string } {
    return r.status === "fulfilled"
      ? r.value
      : { error: String((r as PromiseRejectedResult).reason) };
  }

  function n(r: PromiseSettledResult<{ added: number; updated: number }>, k: "added" | "updated") {
    return r.status === "fulfilled" ? r.value[k] : 0;
  }

  function nd(r: PromiseSettledResult<{ added: number; updated: number; deactivated: number }>) {
    return r.status === "fulfilled" && "deactivated" in r.value ? r.value.deactivated : 0;
  }

  const result = {
    durationMs: Date.now() - startedAt,
    newCompanies: companiesAfter - companiesBefore,
    sources: {
      greenhouse: val(greenhouse),
      lever: val(lever),
      ashby: val(ashby),
      jsearch: val(jsearch),
      adzuna: val(adzuna),
    },
    totals: {
      added: n(greenhouse, "added") + n(lever, "added") + n(ashby, "added") + n(jsearch, "added") + n(adzuna, "added"),
      updated: n(greenhouse, "updated") + n(lever, "updated") + n(ashby, "updated") + n(jsearch, "updated") + n(adzuna, "updated"),
      deactivated: nd(greenhouse) + nd(lever) + nd(ashby),
    },
  };

  console.log("[sync] Complete:", JSON.stringify({ ...result.totals, newCompanies: result.newCompanies }));
  return NextResponse.json(result);
}
