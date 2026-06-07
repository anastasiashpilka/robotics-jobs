import { Resend } from "resend";
import nodemailer from "nodemailer";

// Resend client (used only when GMAIL creds are absent)
let _resend: Resend | null = null;
export function getResend(): Resend {
  if (!_resend) _resend = new Resend(process.env.RESEND_API_KEY);
  return _resend;
}

export const FROM_ADDRESS =
  process.env.NODE_ENV === "production"
    ? "RoboJobs <alerts@robojobs.dev>"
    : "RoboJobs <onboarding@resend.dev>";

// ── Universal send ────────────────────────────────────────────────────────────
// Uses Gmail SMTP when GMAIL_USER + GMAIL_APP_PASSWORD are set (sends to any
// email without domain verification). Falls back to Resend otherwise.

interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
}

export async function sendEmail({ to, subject, html }: SendEmailOptions): Promise<void> {
  const gmailUser = process.env.GMAIL_USER;
  const gmailPass = process.env.GMAIL_APP_PASSWORD;

  console.log("[sendEmail] GMAIL_USER:", gmailUser ? "SET" : "MISSING");
  console.log("[sendEmail] GMAIL_APP_PASSWORD:", gmailPass ? "SET" : "MISSING");

  if (gmailUser && gmailPass) {
    const transport = nodemailer.createTransport({
      service: "gmail",
      auth: { user: gmailUser, pass: gmailPass },
    });

    await transport.sendMail({
      from: `RoboJobs <${gmailUser}>`,
      to,
      subject,
      html,
    });
    return;
  }

  // Fallback: Resend (обмежений — тільки на власний email без верифікованого домену)
  const { error } = await getResend().emails.send({
    from: FROM_ADDRESS,
    to,
    subject,
    html,
  });
  if (error) throw new Error(error.message);
}
