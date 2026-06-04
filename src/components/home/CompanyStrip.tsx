import { getFeaturedCompanies } from "@/lib/queries/companies";
import { CompanyLogo } from "@/components/ui/company-logo";

export default async function CompanyStrip() {
  const companies = await getFeaturedCompanies();

  if (companies.length === 0) return null;

  // Double the list so the marquee loops seamlessly
  const items = [...companies, ...companies];

  return (
    <section className="py-10">
      <p className="mb-6 text-center text-xs font-semibold uppercase tracking-widest text-muted-foreground">
        Companies hiring on RoboJobs
      </p>
      <div className="relative overflow-hidden">
        {/* Fade edges */}
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-background to-transparent sm:w-32" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-background to-transparent sm:w-32" />

        <div className="animate-marquee flex">
          {items.map((company, idx) => (
            <div
              key={`${company.id}-${idx}`}
              className="mx-6 flex shrink-0 items-center gap-2.5"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted">
                <CompanyLogo name={company.name} logoUrl={company.logoUrl} website={company.website} size={36} />
              </div>
              <span className="whitespace-nowrap text-sm font-medium text-muted-foreground">
                {company.name}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
