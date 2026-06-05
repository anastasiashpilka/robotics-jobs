import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { jobAlerts } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { render } from "@react-email/render";
import ConfirmationEmail from "@/lib/email/ConfirmationEmail";
import { getResend, FROM_ADDRESS } from "@/lib/email/resend";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { email, filters, frequency } = body as {
    email: string;
    filters: Record<string, unknown>;
    frequency: "daily" | "weekly";
  };

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Valid email required" }, { status: 400 });
  }

  const token = crypto.randomUUID();
  const filtersJson = JSON.stringify(filters ?? {});

  // Upsert: if same email exists (unverified), replace it; if verified, skip
  const existing = await db.query.jobAlerts.findFirst({
    where: eq(jobAlerts.email, email),
  });

  if (existing?.isVerified) {
    return NextResponse.json(
      { error: "An active alert already exists for this email." },
      { status: 409 }
    );
  }

  if (existing) {
    await db
      .update(jobAlerts)
      .set({ filters: filtersJson, frequency, verificationToken: token })
      .where(eq(jobAlerts.id, existing.id));
  } else {
    await db.insert(jobAlerts).values({
      email,
      filters: filtersJson,
      frequency,
      isVerified: false,
      verificationToken: token,
    });
  }

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? "https://robojobs.dev";
  const verifyUrl = `${baseUrl}/api/alerts/verify?token=${token}`;

  const html = await render(
    ConfirmationEmail({ verifyUrl, frequency }) as React.ReactElement
  );

  const { error: sendError } = await getResend().emails.send({
    from: FROM_ADDRESS,
    to: email,
    subject: "Confirm your RoboJobs alert",
    html,
  });

  if (sendError) {
    console.error("Resend error:", sendError);
    return NextResponse.json(
      { error: "Failed to send confirmation email. Please try again." },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true });
}
