import { db } from "@/lib/db";
import { companyFollows, companies } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";

export async function getFollowedCompanies(userId: string) {
  return db
    .select({ company: companies, followedAt: companyFollows.createdAt })
    .from(companyFollows)
    .innerJoin(companies, eq(companyFollows.companyId, companies.id))
    .where(eq(companyFollows.userId, userId));
}

export async function isFollowingCompany(userId: string, companyId: string): Promise<boolean> {
  const row = await db.query.companyFollows.findFirst({
    where: and(eq(companyFollows.userId, userId), eq(companyFollows.companyId, companyId)),
  });
  return !!row;
}

export async function followCompany(userId: string, companyId: string): Promise<void> {
  await db
    .insert(companyFollows)
    .values({ userId, companyId })
    .onConflictDoNothing();
}

export async function unfollowCompany(userId: string, companyId: string): Promise<void> {
  await db
    .delete(companyFollows)
    .where(and(eq(companyFollows.userId, userId), eq(companyFollows.companyId, companyId)));
}

export async function getCompanyFollowerEmails(companyId: string): Promise<string[]> {
  const { users } = await import("@/lib/db/schema");
  const rows = await db
    .select({ email: users.email })
    .from(companyFollows)
    .innerJoin(users, eq(companyFollows.userId, users.id))
    .where(eq(companyFollows.companyId, companyId));
  return rows.flatMap((r) => (r.email ? [r.email] : []));
}
