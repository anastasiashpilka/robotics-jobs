import Link from "next/link";
import { Bot, X, Globe, Code2 } from "lucide-react";
import { Separator } from "@/components/ui/separator";

export default function Footer() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="mx-auto max-w-screen-2xl px-6 py-12 sm:px-10">
        <div className="grid grid-cols-2 gap-8 lg:grid-cols-5">
          {/* Brand column — spans 2 cols on mobile, 1 on desktop */}
          <div className="col-span-2 lg:col-span-1">
            <Link href="/" className="flex items-center gap-2">
              <Bot className="h-5 w-5 text-primary" />
              <span className="text-lg font-bold tracking-tight">
                <span className="text-primary">Robo</span>
                <span className="text-foreground">Jobs</span>
              </span>
            </Link>
            <p className="mt-3 text-sm text-muted-foreground">
              The premier job board for robotics engineers. Building the future,
              one hire at a time.
            </p>
            <div className="mt-4 flex gap-3">
              <a
                href="#"
                aria-label="Twitter"
                className="text-muted-foreground transition-colors hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </a>
              <a
                href="#"
                aria-label="LinkedIn"
                className="text-muted-foreground transition-colors hover:text-foreground"
              >
                <Globe className="h-4 w-4" />
              </a>
              <a
                href="#"
                aria-label="GitHub"
                className="text-muted-foreground transition-colors hover:text-foreground"
              >
                <Code2 className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* For Candidates */}
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              For Candidates
            </h3>
            <ul className="mt-3 space-y-2">
              {[
                { href: "/jobs", label: "Browse Jobs" },
                { href: "/companies", label: "Companies" },
                { href: "/alerts", label: "Job Alerts" },
                { href: "/", label: "Career Resources" },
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
            <h3 className="text-sm font-semibold text-foreground">
              For Employers
            </h3>
            <ul className="mt-3 space-y-2">
              {[
                { href: "/post-job", label: "Post a Job" },
                { href: "/", label: "Pricing" },
                { href: "/", label: "Employer Branding" },
                { href: "/", label: "Talent Search" },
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

          {/* Resources */}
          <div>
            <h3 className="text-sm font-semibold text-foreground">Resources</h3>
            <ul className="mt-3 space-y-2">
              {[
                { href: "/", label: "Blog" },
                { href: "/", label: "Salary Guide" },
                { href: "/", label: "Interview Prep" },
                { href: "/", label: "API" },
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

          {/* Company */}
          <div>
            <h3 className="text-sm font-semibold text-foreground">Company</h3>
            <ul className="mt-3 space-y-2">
              {[
                { href: "/", label: "About" },
                { href: "/", label: "Contact" },
                { href: "/", label: "Privacy" },
                { href: "/", label: "Terms" },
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
          <p>Made with ♥ for robotics engineers</p>
        </div>
      </div>
    </footer>
  );
}
