import type { Metadata } from "next";
import { Bot, Sparkles } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { getJobStats } from "@/lib/queries/jobs";
import { getCompanyStats } from "@/lib/queries/companies";
import SignInForm from "./SignInForm";

export const metadata: Metadata = { title: "Sign In" };

export default async function SignInPage() {
  const [stats, companyCount] = await Promise.all([
    getJobStats(),
    getCompanyStats(),
  ]);

  return (
    <div className="dot-grid relative flex min-h-[calc(100vh-4rem)] overflow-hidden">
      {/* Background glow */}
      <div className="pointer-events-none absolute inset-0">
        <div className="animate-glow-breathe absolute left-1/2 top-1/2 h-[600px] w-[800px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/8 blur-3xl" />
      </div>

      {/* Edge fades */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-background to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-background to-transparent" />

      {/* Left brand panel — desktop only */}
      <div className="relative hidden flex-col justify-between p-12 lg:flex lg:w-5/12 xl:w-[45%]">
        <Link href="/" className="flex items-center gap-2">
          <Bot className="h-6 w-6 text-primary" />
          <span className="text-xl font-bold tracking-tight">
            <span className="text-primary">Robo</span>
            <span className="text-foreground">Jobs</span>
          </span>
        </Link>

        <div className="space-y-6">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
            <Sparkles className="h-3 w-3" />
            The #1 robotics job board
          </div>

          <h2 className="font-heading text-4xl font-bold leading-tight tracking-tight xl:text-5xl">
            Build the future of{" "}
            <span className="bg-gradient-to-r from-[oklch(0.80_0.16_195)] via-primary to-[oklch(0.50_0.13_245)] bg-clip-text text-transparent">
              robotics
            </span>
          </h2>

          <p className="max-w-sm text-lg leading-relaxed text-muted-foreground">
            Join thousands of robotics professionals finding roles at the
            world&apos;s most innovative companies.
          </p>

          <div className="flex items-center gap-8 pt-2">
            <div>
              <p className="text-3xl font-bold tabular-nums text-primary">
                {stats.total.toLocaleString()}+
              </p>
              <p className="mt-0.5 text-sm text-muted-foreground">Active Jobs</p>
            </div>
            <div className="h-10 w-px bg-border" />
            <div>
              <p className="text-3xl font-bold tabular-nums text-primary">
                {companyCount.toLocaleString()}+
              </p>
              <p className="mt-0.5 text-sm text-muted-foreground">Companies</p>
            </div>
          </div>
        </div>

        <p className="text-sm text-muted-foreground">
          © {new Date().getFullYear()} RoboJobs. All rights reserved.
        </p>
      </div>

      {/* Right form panel */}
      <div className="relative flex flex-1 flex-col items-center justify-center px-4 py-12 lg:border-l lg:border-border/60">
        <Suspense>
          <SignInForm />
        </Suspense>
      </div>
    </div>
  );
}
