import Link from "next/link";
import { Bot } from "lucide-react";
import { Separator } from "@/components/ui/separator";

export default function Footer() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="mx-auto max-w-screen-2xl px-6 py-12 sm:px-10">
        <div className="grid grid-cols-2 gap-8 lg:grid-cols-4">
          {/* Brand — spans 2 cols on mobile, 1 on desktop */}
          <div className="col-span-2 lg:col-span-2">
            <Link href="/" className="flex items-center gap-2">
              <Bot className="h-5 w-5 text-primary" />
              <span className="text-lg font-bold tracking-tight">
                <span className="text-primary">Robo</span>
                <span className="text-foreground">Jobs</span>
              </span>
            </Link>
            <p className="mt-3 max-w-sm text-sm text-muted-foreground">
              The premier job board for robotics engineers. Find your next role
              in autonomous systems, manipulation, perception, and more.
            </p>
          </div>

          {/* For Candidates */}
          <div>
            <h3 className="text-sm font-semibold text-foreground">For Candidates</h3>
            <ul className="mt-3 space-y-2">
              {[
                { href: "/jobs", label: "Browse Jobs" },
                { href: "/companies", label: "Companies" },
                { href: "/alerts", label: "Job Alerts" },
                { href: "/dashboard", label: "My Applications" },
              ].map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* For Employers */}
          <div>
            <h3 className="text-sm font-semibold text-foreground">For Employers</h3>
            <ul className="mt-3 space-y-2">
              {[
                { href: "/post-job", label: "Post a Job" },
                { href: "/employer", label: "Employer Dashboard" },
                { href: "/companies", label: "Browse Companies" },
              ].map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <Separator className="my-8" />

        <div className="flex flex-col items-center justify-between gap-2 text-xs text-muted-foreground sm:flex-row">
          <p>© {new Date().getFullYear()} RoboJobs. All rights reserved.</p>
          <p>Built for robotics engineers, by robotics engineers.</p>
        </div>
      </div>
    </footer>
  );
}
