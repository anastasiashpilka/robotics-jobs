import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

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
