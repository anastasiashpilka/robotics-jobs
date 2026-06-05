import { Resend } from "resend";

let _resend: Resend | null = null;

export function getResend(): Resend {
  if (!_resend) {
    _resend = new Resend(process.env.RESEND_API_KEY);
  }
  return _resend;
}

export const FROM_ADDRESS =
  process.env.NODE_ENV === "production"
    ? "RoboJobs <alerts@robojobs.dev>"
    : "RoboJobs <onboarding@resend.dev>";
