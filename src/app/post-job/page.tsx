import type { Metadata } from "next";
import { Sparkles, Clock, Users, Star } from "lucide-react";
import PostJobForm from "./PostJobForm";

export const metadata: Metadata = {
  title: "Post a Job",
  description:
    "Submit a robotics job listing to reach engineers with ROS2, C++, Python, computer vision, and SLAM expertise. Free listings go live within 24 hours.",
};

const perks = [
  { icon: Users, label: "45,000+ robotics engineers" },
  { icon: Clock, label: "Live within 24 hours" },
  { icon: Star, label: "30-day featured listing" },
  { icon: Sparkles, label: "Free to post" },
];

const steps = [
  { num: "01", label: "Company info" },
  { num: "02", label: "Job details" },
  { num: "03", label: "Skills & tags" },
  { num: "04", label: "Application link" },
];

export default function PostJobPage() {
  return (
    <div className="md:flex md:h-[calc(100dvh-4rem)] md:overflow-hidden">
      {/* Left panel — sticky context */}
      <div className="shrink-0 bg-muted/30 md:w-72 md:overflow-y-auto md:border-r md:border-border lg:w-80">
        <div className="px-6 py-12 sm:px-10 md:px-8 md:py-14 lg:px-10">
          {/* Icon */}
          <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10">
            <Sparkles className="h-6 w-6 text-primary" />
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Post a Job
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Reach thousands of robotics engineers worldwide. Listings are free,
            reviewed within 24 hours, and stay live for 30 days.
          </p>

          {/* Perks */}
          <ul className="mt-8 space-y-3">
            {perks.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-3">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                  <Icon className="h-3.5 w-3.5 text-primary" />
                </div>
                <span className="text-sm text-muted-foreground">{label}</span>
              </li>
            ))}
          </ul>

          {/* Form steps guide */}
          <div className="mt-10">
            <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              What you&apos;ll fill in
            </p>
            <ol className="space-y-3">
              {steps.map(({ num, label }) => (
                <li key={num} className="flex items-center gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border bg-background text-xs font-bold text-muted-foreground">
                    {num}
                  </span>
                  <span className="text-sm text-muted-foreground">{label}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>

      {/* Right panel — scrollable form */}
      <div className="flex-1 md:overflow-y-auto">
        <div className="mx-auto max-w-2xl px-6 py-12 sm:px-10 md:px-10 md:py-14">
          <PostJobForm />
        </div>
      </div>
    </div>
  );
}
