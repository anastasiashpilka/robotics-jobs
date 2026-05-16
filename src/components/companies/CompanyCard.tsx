import Link from "next/link";
import { MapPin } from "lucide-react";
import { CompanyLogo } from "@/components/ui/company-logo";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { COMPANY_CATEGORIES } from "@/lib/types";
import type { Company } from "@/lib/db/schema";

type Props = {
  company: Company;
  jobCount: number;
};

const CATEGORY_LABEL = COMPANY_CATEGORIES.reduce<Record<string, string>>(
  (acc, c) => ({ ...acc, [c.value]: c.label }),
  {}
);

export default function CompanyCard({ company, jobCount }: Props) {
  const visibleCategories = (company.categories ?? []).slice(0, 3);
  const extraCount = (company.categories?.length ?? 0) - visibleCategories.length;

  return (
    <Card
      className={cn(
        "relative p-5 transition-shadow hover:shadow-md",
        company.isFeatured && "border-primary/40 bg-primary/[0.02]"
      )}
    >
      {company.isFeatured && (
        <span className="absolute right-3 top-3 rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-semibold text-teal-700">
          Featured
        </span>
      )}

      <div className="flex items-start gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted">
          <CompanyLogo name={company.name} logoUrl={company.logoUrl} size={48} />
        </div>

        <div className="min-w-0 flex-1">
          <Link
            href={`/companies/${company.slug}`}
            className="font-semibold text-foreground hover:text-primary"
          >
            {company.name}
          </Link>
          {company.headquarters && (
            <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
              <MapPin className="h-3 w-3 shrink-0" />
              {company.headquarters}
            </p>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {visibleCategories.map((cat) => (
            <Badge key={cat} variant="secondary" className="text-xs">
              {CATEGORY_LABEL[cat] ?? cat}
            </Badge>
          ))}
          {extraCount > 0 && (
            <span className="text-xs text-muted-foreground">+{extraCount} more</span>
          )}
        </div>
        <Link
          href={`/companies/${company.slug}`}
          className="shrink-0 text-xs font-medium text-teal-700 hover:text-teal-800"
        >
          {jobCount} open {jobCount === 1 ? "role" : "roles"}
        </Link>
      </div>
    </Card>
  );
}
