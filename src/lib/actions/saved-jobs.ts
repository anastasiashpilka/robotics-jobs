"use server";

import { auth } from "@/auth";
import { db } from "@/lib/db";
import { savedJobs } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export async function toggleSaveJob(jobId: string): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Not authenticated");

  const userId = session.user.id;

  const existing = await db
    .select()
    .from(savedJobs)
    .where(and(eq(savedJobs.userId, userId), eq(savedJobs.jobId, jobId)))
    .limit(1);

  if (existing.length > 0) {
    await db
      .delete(savedJobs)
      .where(and(eq(savedJobs.userId, userId), eq(savedJobs.jobId, jobId)));
  } else {
    await db.insert(savedJobs).values({ userId, jobId });
  }

  revalidatePath("/jobs");
  revalidatePath("/saved");
}
