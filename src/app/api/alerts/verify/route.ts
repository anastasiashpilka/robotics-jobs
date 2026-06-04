import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { jobAlerts } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");

  if (!token) {
    return NextResponse.redirect(new URL("/alerts?error=invalid", req.url));
  }

  const alert = await db.query.jobAlerts.findFirst({
    where: eq(jobAlerts.verificationToken, token),
  });

  if (!alert) {
    return NextResponse.redirect(new URL("/alerts?error=invalid", req.url));
  }

  if (alert.isVerified) {
    return NextResponse.redirect(new URL("/alerts?verified=already", req.url));
  }

  await db
    .update(jobAlerts)
    .set({ isVerified: true })
    .where(eq(jobAlerts.id, alert.id));

  return NextResponse.redirect(new URL("/alerts?verified=true", req.url));
}


