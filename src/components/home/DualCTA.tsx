import { Bell, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FadeIn } from "@/components/ui/fade-in";
import Link from "next/link";
import AlertInput from "./AlertInput";

export default function DualCTA() {
  return (
    <section className="border-t border-border/50 bg-muted/40 py-20">
      <div className="mx-auto max-w-screen-2xl px-6 sm:px-10">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Left: Job alerts */}
          <FadeIn direction="up" delay={0.1} className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 sm:p-8">
            <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-primary/8 blur-2xl" />
            <div className="relative">
              <div className="mb-4 inline-flex rounded-xl border border-primary/20 bg-primary/10 p-3">
                <Bell className="h-6 w-6 text-primary" />
              </div>
              <h2 className="font-heading mb-2 text-2xl font-bold sm:text-3xl">Never miss your dream job</h2>
              <p className="mb-6 text-muted-foreground">
                Get personalized job alerts delivered to your inbox. Filter by
                skills, location, and company.
              </p>
              <AlertInput />
              <p className="mt-3 text-xs text-muted-foreground">
                By subscribing, you agree to our privacy policy. Unsubscribe
                anytime.
              </p>
            </div>
          </FadeIn>

          {/* Right: Employer CTA */}
          <FadeIn direction="up" delay={0.2} className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 sm:p-8">
            <div className="pointer-events-none absolute -left-16 -top-16 h-48 w-48 rounded-full bg-primary/6 blur-2xl" />
            <div className="relative">
              <div className="mb-4 inline-flex rounded-xl border border-primary/20 bg-primary/10 p-3">
                <Sparkles className="h-6 w-6 text-primary" />
              </div>
              <h2 className="font-heading mb-2 text-2xl font-bold sm:text-3xl">Hiring robotics talent?</h2>
              <p className="mb-6 text-muted-foreground">
                Reach robotics engineers actively looking for their next
                opportunity. Post your job in minutes.
              </p>
              <ul className="mb-8 space-y-2.5">
                {[
                  "Reach engineers actively searching for their next role",
                  "30-day listing with direct apply links — set up in minutes",
                  "Featured placement puts your role at the top",
                ].map((item) => (
                  <li
                    key={item}
                    className="flex items-center gap-2.5 text-sm text-muted-foreground"
                  >
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                    {item}
                  </li>
                ))}
              </ul>
              <Button render={<Link href="/post-job" />} nativeButton={false}>Post a Job →</Button>
            </div>
          </FadeIn>
        </div>
      </div>
    </section>
  );
}
