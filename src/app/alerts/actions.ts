"use server";

import { auth } from "@/auth";
import { db } from "@/lib/db";
import { jobAlerts } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";

export async function updateAlert(
  alertId: string,
  data: { filters: Record<string, unknown>; frequency: "daily" | "weekly" }
): Promise<{ error?: string }> {
  const session = await auth();
  if (!session?.user?.email) return { error: "Not authenticated." };

  const updated = await db
    .update(jobAlerts)
    .set({ filters: JSON.stringify(data.filters), frequency: data.frequency })
    .where(and(eq(jobAlerts.id, alertId), eq(jobAlerts.email, session.user.email)))
    .returning({ id: jobAlerts.id });

  if (!updated.length) return { error: "Alert not found." };
  return {};
}

export async function deleteAlert(alertId: string): Promise<{ error?: string }> {
  const session = await auth();
  if (!session?.user?.email) {
    return { error: "Not authenticated." };
  }

  const deleted = await db
    .delete(jobAlerts)
    .where(and(eq(jobAlerts.id, alertId), eq(jobAlerts.email, session.user.email)))
    .returning({ id: jobAlerts.id });

  if (!deleted.length) {
    return { error: "Alert not found." };
  }

  return {};
}
