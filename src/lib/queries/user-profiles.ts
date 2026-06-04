import { db } from "@/lib/db";
import { userProfiles } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import type { UserProfile } from "@/lib/db/schema";

export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  const row = await db.query.userProfiles.findFirst({
    where: eq(userProfiles.userId, userId),
  });
  return row ?? null;
}

export async function upsertUserProfile(
  userId: string,
  data: Partial<Omit<UserProfile, "userId" | "updatedAt">>
): Promise<UserProfile> {
  const [row] = await db
    .insert(userProfiles)
    .values({ userId, ...data, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: userProfiles.userId,
      set: { ...data, updatedAt: new Date() },
    })
    .returning();
  return row;
}
