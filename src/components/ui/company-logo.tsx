"use client";

import { useState } from "react";
import Image from "next/image";

type Props = {
  name: string;
  logoUrl: string | null | undefined;
  website?: string | null | undefined;
  size: number;
  className?: string;
};

const AVATAR_PALETTES = [
  "bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300",
  "bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300",
  "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300",
  "bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300",
  "bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300",
  "bg-cyan-100 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-300",
  "bg-orange-100 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300",
  "bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300",
];

function nameToIndex(name: string): number {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return hash % AVATAR_PALETTES.length;
}

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function toClearbitUrl(website: string): string | null {
  try {
    const url = new URL(website.startsWith("http") ? website : `https://${website}`);
    const domain = url.hostname.replace(/^www\./, "");
    return `https://logo.clearbit.com/${domain}`;
  } catch {
    return null;
  }
}

function isValidLogoSrc(src: string): boolean {
  if (src.startsWith("/")) return true;
  try {
    const url = new URL(src);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

// Convert legacy img.logo.dev and dead clearbit URLs to Google Favicon V2
function normalizeLogo(logoUrl: string): string {
  const logoDevMatch = logoUrl.match(/^https?:\/\/img\.logo\.dev\/(.+?)(?:\?.*)?$/);
  if (logoDevMatch) {
    return `https://t0.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://${logoDevMatch[1]}&size=128`;
  }
  const clearbitMatch = logoUrl.match(/^https?:\/\/logo\.clearbit\.com\/(.+?)(?:\?.*)?$/);
  if (clearbitMatch) {
    return `https://t0.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://${clearbitMatch[1]}&size=128`;
  }
  return logoUrl;
}

function Initials({ name, size }: { name: string; size: number }) {
  const palette = AVATAR_PALETTES[nameToIndex(name ?? "")];
  const fontSize = size <= 32 ? "text-[10px]" : size <= 44 ? "text-xs" : "text-sm";
  return (
    <span
      className={`flex h-full w-full items-center justify-center ${palette} ${fontSize} font-bold tracking-tight`}
      aria-label={name}
    >
      {getInitials(name ?? "?")}
    </span>
  );
}

export function CompanyLogo({ name, logoUrl, website, size, className = "object-contain" }: Props) {
  const [logoFailed, setLogoFailed] = useState(false);
  const [clearbitFailed, setClearbitFailed] = useState(false);

  const clearbit = website ? toClearbitUrl(website) : null;

  const normalized = logoUrl ? normalizeLogo(logoUrl) : null;
  const effectiveLogo = normalized && isValidLogoSrc(normalized) ? normalized : null;

  // 1. Try the stored logoUrl first (goes through Next.js optimizer — no unoptimized)
  if (effectiveLogo && !logoFailed) {
    return (
      <Image
        src={effectiveLogo}
        alt={name}
        width={size}
        height={size}
        className={className}
        onError={() => setLogoFailed(true)}
      />
    );
  }

  // 2. Fall back to Clearbit derived from website
  if (clearbit && !clearbitFailed) {
    return (
      <Image
        src={clearbit}
        alt={name}
        width={size}
        height={size}
        className={className}
        onError={() => setClearbitFailed(true)}
      />
    );
  }

  // 3. Final fallback: colored initials avatar
  return <Initials name={name} size={size} />;
}
