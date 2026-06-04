import { db } from "@/lib/db";
import { syncLogs } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";
import type { SyncLog } from "@/lib/db/schema";

export async function startSyncLog(source: string): Promise<string> {
  const [row] = await db
    .insert(syncLogs)
    .values({ source })
    .returning({ id: syncLogs.id });
  return row.id;
}

export async function finishSyncLog(
  id: string,
  data: { jobsAdded: number; jobsUpdated: number; jobsSkipped: number; error?: string }
): Promise<void> {
  await db
    .update(syncLogs)
    .set({ ...data, endedAt: new Date() })
    .where(eq(syncLogs.id, id));
}

export async function getRecentSyncLogs(limit = 50): Promise<SyncLog[]> {
  return db
    .select()
    .from(syncLogs)
    .orderBy(desc(syncLogs.startedAt))
    .limit(limit);
}

export async function getLastSyncPerSource(): Promise<SyncLog[]> {
  const sources = ["greenhouse", "lever", "ashby", "jsearch", "adzuna"];
  const results = await Promise.all(
    sources.map((source) =>
      db.query.syncLogs.findFirst({
        where: eq(syncLogs.source, source),
        orderBy: desc(syncLogs.startedAt),
      })
    )
  );
  return results.filter(Boolean) as SyncLog[];
}
