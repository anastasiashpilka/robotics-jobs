"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { jobs } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";

export async function toggleJobActive(jobId: string, isActive: boolean) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");

  await db
    .update(jobs)
    .set({ isActive })
    .where(and(eq(jobs.id, jobId), eq(jobs.postedByUserId, session.user.id)));

  revalidatePath("/employer");
}

export async function deleteJob(jobId: string) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");

  await db
    .delete(jobs)
    .where(and(eq(jobs.id, jobId), eq(jobs.postedByUserId, session.user.id)));

  revalidatePath("/employer");
}
