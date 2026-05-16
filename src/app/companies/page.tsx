import type { Metadata } from "next";
import { getCompanies, getCompanyJobCounts } from "@/lib/queries/companies";
import CompanyCard from "@/components/companies/CompanyCard";
import CompanyFilters from "@/components/companies/CompanyFilters";
import type { CompanyCategory } from "@/lib/types";

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export const metadata: Metadata = {
  title: "Robotics Companies — Browse top employers",
  description:
    "Browse leading robotics companies hiring now. Filter by autonomous vehicles, humanoid robots, industrial automation, and more.",
};

export default async function CompaniesPage({ searchParams }: PageProps) {
  const params = await searchParams;

  const query = params.query as string | undefined;
  const categoryParam = params.category;
  const categories = (
    Array.isArray(categoryParam)
      ? categoryParam
      : categoryParam
      ? [categoryParam]
      : []
  ) as CompanyCategory[];

  const companies = await getCompanies({ query, categories });
  const jobCounts = await getCompanyJobCounts(companies.map((c) => c.id));

  return (
    <div className="mx-auto max-w-screen-2xl px-6 py-8 sm:px-10">
      <div className="mb-6">
        <h1 className="text-xl font-semibold">
          {companies.length} {companies.length === 1 ? "company" : "companies"}
        </h1>
      </div>

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <aside className="w-full lg:sticky lg:top-24 lg:w-64 lg:shrink-0">
          <CompanyFilters />
        </aside>

        <main className="min-w-0 flex-1">
          {companies.length === 0 ? (
            <div className="flex flex-col items-center gap-4 py-24 text-center">
              <span className="text-5xl">🏭</span>
              <h2 className="text-xl font-semibold">No companies found</h2>
              <p className="max-w-xs text-sm text-muted-foreground">
                Try removing some filters or search for a different name.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {companies.map((company) => (
                <CompanyCard
                  key={company.id}
                  company={company}
                  jobCount={jobCounts[company.id] ?? 0}
                />
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
