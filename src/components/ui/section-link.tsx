import Link from "next/link";
import { ArrowRight } from "lucide-react";

interface SectionLinkProps {
  href: string;
  children: React.ReactNode;
}

export function SectionLink({ href, children }: SectionLinkProps) {
  return (
    <Link href={href} className="flex shrink-0 items-center gap-1 text-sm text-primary hover:underline">
      {children} <ArrowRight className="h-4 w-4" />
    </Link>
  );
}
