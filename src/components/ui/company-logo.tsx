"use client";

import { useState } from "react";
import Image from "next/image";

type Props = {
  name: string;
  logoUrl: string | null | undefined;
  size: number;
  className?: string;
};

export function CompanyLogo({ name, logoUrl, size, className = "object-contain" }: Props) {
  const [failed, setFailed] = useState(false);
  const initial = name?.[0]?.toUpperCase() ?? "?";

  if (!logoUrl || failed) {
    return (
      <span className="text-base font-bold text-muted-foreground" aria-label={name}>
        {initial}
      </span>
    );
  }

  return (
    <Image
      src={logoUrl}
      alt={name}
      width={size}
      height={size}
      className={className}
      unoptimized
      onError={() => setFailed(true)}
    />
  );
}
