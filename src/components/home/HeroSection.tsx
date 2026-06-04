import { Sparkles } from "lucide-react";
import { getJobStats } from "@/lib/queries/jobs";
import { getCompanyStats } from "@/lib/queries/companies";
import { formatStat } from "@/lib/utils";
import HeroSearchBar from "./HeroSearchBar";

export default async function HeroSection() {
  const [stats, companyCount] = await Promise.all([
    getJobStats(),
    getCompanyStats(),
  ]);

  return (
    <section className="hex-grid relative overflow-hidden border-b border-border py-28 lg:py-36">
      {/* Background glows */}
      <div className="pointer-events-none absolute inset-0">
        <div className="animate-glow-breathe absolute left-1/2 top-0 h-[560px] w-[900px] -translate-x-1/2 -translate-y-1/3 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute left-1/4 top-1/2 h-48 w-48 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/6 blur-2xl" />
        <div className="absolute right-1/4 top-1/3 h-32 w-32 translate-x-1/2 rounded-full bg-primary/5 blur-2xl" />
      </div>

      {/* Edge fades to blend the dot grid into solid background */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-background to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-background to-transparent" />

      <div className="relative mx-auto flex max-w-screen-2xl flex-col items-center gap-8 px-6 text-center sm:px-10">
        {/* Badge pill */}
        <div
          className="animate-hero-fade inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary"
          style={{ animationDelay: "0ms" }}
        >
          <Sparkles className="h-3 w-3" />
          Built exclusively for robotics engineers
        </div>

        {/* Headline */}
        <div
          className="animate-hero-fade space-y-4"
          style={{ animationDelay: "80ms" }}
        >
          <h1 className="font-heading text-4xl font-bold tracking-tight sm:text-6xl lg:text-7xl xl:text-8xl">
            Build the future of{" "}
            <span className="bg-gradient-to-r from-[oklch(0.80_0.18_195)] via-primary to-[oklch(0.50_0.13_245)] bg-clip-text text-transparent">
              robotics
            </span>
          </h1>
          <p className="mx-auto max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-xl">
            Find your next role at the world&apos;s most innovative robotics
            companies. From autonomous vehicles to humanoid robots.
          </p>
        </div>

        {/* Search bar */}
        <div
          className="animate-hero-fade w-full max-w-2xl lg:max-w-3xl"
          style={{ animationDelay: "160ms" }}
        >
          <HeroSearchBar />
        </div>

        {/* Stats with vertical dividers — only rendered when numbers are meaningful */}
        {(() => {
          const statItems = [
            { value: formatStat(stats.total), label: "Active Jobs" },
            { value: formatStat(companyCount), label: "Companies" },
            { value: formatStat(stats.recentlyAdded), label: "Added this week" },
          ].filter((s) => s.value !== null);

          if (statItems.length === 0) return null;

          return (
            <div
              className="animate-hero-fade flex items-center justify-center pt-2"
              style={{ animationDelay: "240ms" }}
            >
              {statItems.map((stat, i) => (
                <div key={stat.label} className="flex items-center">
                  {i > 0 && <div className="h-8 w-px shrink-0 bg-border sm:h-12" />}
                  <div className="px-4 text-center sm:px-8">
                    <p className="font-mono text-3xl font-bold tabular-nums text-primary sm:text-4xl lg:text-5xl">
                      {stat.value}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground sm:text-base">{stat.label}</p>
                  </div>
                </div>
              ))}
            </div>
          );
        })()}
      </div>
    </section>
  );
}
