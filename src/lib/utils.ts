import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import type { UserProfile } from "@/lib/db/schema";
import { CURRENCY_SYMBOLS } from "@/lib/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatStat(n: number): string | null {
  if (n >= 1000) return `${Math.floor(n / 100) * 100}+`;
  if (n >= 200)  return `${Math.floor(n / 50) * 50}+`;
  if (n >= 50)   return `${Math.floor(n / 10) * 10}+`;
  if (n >= 20)   return `${n}+`;
  return null;
}

export function getCurrencySymbol(currency: string | null | undefined): string {
  return CURRENCY_SYMBOLS[currency ?? "USD"] ?? currency ?? "$";
}

export function isClosingSoon(expiresAt: Date | null | undefined): boolean {
  if (!expiresAt) return false;
  const msLeft = new Date(expiresAt).getTime() - Date.now();
  return msLeft > 0 && msLeft < 7 * 24 * 60 * 60 * 1000;
}

export function calcProfileScore(profile: UserProfile | null): number {
  if (!profile) return 0;
  let score = 0;
  if (profile.headline) score += 20;
  if ((profile.skills?.length ?? 0) >= 3) score += 30;
  if (profile.bio) score += 20;
  if (profile.location) score += 15;
  if (profile.githubUrl || profile.linkedinUrl) score += 15;
  return score;
}
