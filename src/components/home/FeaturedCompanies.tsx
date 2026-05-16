import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CompanyLogo } from "@/components/ui/company-logo";
import { getFeaturedCompanies } from "@/lib/queries/companies";

export default async function FeaturedCompanies() {
  const featured = await getFeaturedCompanies();

  if (featured.length === 0) return null;

  return (
    <section className="border-t border-border py-14">
      <div className="mx-auto max-w-screen-2xl px-6 sm:px-10">
        <div className="mb-8 flex items-center justify-between">
          <h2 className="text-3xl font-bold">Featured companies</h2>
          <Link
            href="/companies"
            className="flex items-center gap-1 text-sm text-primary hover:underline"
          >
            View all companies <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {featured.map((company) => (
            <Link
              key={company.id}
              href={`/companies/${company.slug}`}
              className="flex flex-col items-center gap-3 rounded-xl border border-border p-6 text-center transition-colors hover:border-primary/40 hover:bg-primary/[0.02]"
            >
              <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted">
                <CompanyLogo name={company.name} logoUrl={company.logoUrl} size={56} />
              </div>
              <p className="text-sm font-medium leading-tight">{company.name}</p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
