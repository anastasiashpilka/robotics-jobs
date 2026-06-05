import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { jobAlerts } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

const base = (req: NextRequest) =>
  `${req.nextUrl.protocol}//${req.nextUrl.host}`;

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");

  if (!token) {
    return NextResponse.redirect(`${base(req)}/alerts?error=invalid`);
  }

  try {
    const [alert] = await db
      .select()
      .from(jobAlerts)
      .where(eq(jobAlerts.verificationToken, token))
      .limit(1);

    if (!alert) {
      return NextResponse.redirect(`${base(req)}/alerts?error=invalid`);
    }

    if (alert.isVerified) {
      return NextResponse.redirect(`${base(req)}/alerts?verified=already`);
    }

    await db
      .update(jobAlerts)
      .set({ isVerified: true, verificationToken: null })
      .where(eq(jobAlerts.id, alert.id));

    return NextResponse.redirect(`${base(req)}/alerts?verified=true`);
  } catch (err) {
    console.error("Alert verification error:", err);
    return NextResponse.redirect(`${base(req)}/alerts?error=invalid`);
  }
}
