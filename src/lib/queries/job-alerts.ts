import { db } from "@/lib/db";
import { jobAlerts } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import type { JobAlert } from "@/lib/db/schema";

export async function getUserAlerts(email: string): Promise<JobAlert[]> {
  return db
    .select()
    .from(jobAlerts)
    .where(eq(jobAlerts.email, email));
}
