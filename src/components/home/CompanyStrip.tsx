import { getFeaturedCompanies } from "@/lib/queries/companies";

export default async function CompanyStrip() {
  const companies = await getFeaturedCompanies();

  if (companies.length === 0) return null;

  // Double the list so the marquee loops seamlessly
  const items = [...companies, ...companies];

  return (
    <section className="border-b border-border py-8">
      <p className="mb-6 text-center text-xs font-semibold uppercase tracking-widest text-muted-foreground">
        Trusted by the world&apos;s leading robotics companies
      </p>
      <div className="relative overflow-hidden">
        {/* Fade edges */}
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-background to-transparent sm:w-32" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-background to-transparent sm:w-32" />

        <div className="animate-marquee flex">
          {items.map((company, idx) => {
            const initials = company.name
              .split(" ")
              .map((w) => w[0])
              .join("")
              .slice(0, 2)
              .toUpperCase();
            return (
              <div
                key={`${company.id}-${idx}`}
                className="mx-6 flex shrink-0 items-center gap-2.5"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-muted text-xs font-bold text-foreground">
                  {initials}
                </div>
                <span className="whitespace-nowrap text-sm font-medium text-muted-foreground">
                  {company.name}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
