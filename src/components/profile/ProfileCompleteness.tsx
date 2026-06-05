"use client";

import type { LiveProfileData } from "./ProfileEditContainer";

const items = [
  { label: "Headline", key: "headline" as const, points: 20 },
  { label: "Skills (3+)", key: "skills" as const, points: 30 },
  { label: "Bio", key: "bio" as const, points: 20 },
  { label: "Location", key: "location" as const, points: 15 },
  { label: "GitHub or LinkedIn", key: "links" as const, points: 15 },
];

function calcScore(data: LiveProfileData): number {
  let score = 0;
  if (data.headline) score += 20;
  if (data.skills.length >= 3) score += 30;
  if (data.bio) score += 20;
  if (data.location) score += 15;
  if (data.githubUrl || data.linkedinUrl) score += 15;
  return score;
}

function isDone(data: LiveProfileData, key: string): boolean {
  if (key === "skills") return data.skills.length >= 3;
  if (key === "links") return !!(data.githubUrl || data.linkedinUrl);
  return !!(data as Record<string, unknown>)[key];
}

export default function ProfileCompleteness({ liveData }: { liveData: LiveProfileData }) {
  const score = calcScore(liveData);

  return (
    <div className="mb-6 rounded-xl border border-border bg-card p-5">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm font-semibold">Profile completeness</p>
        <span className="text-sm font-bold text-primary transition-all duration-300">{score}%</span>
      </div>
      <div className="mb-4 h-2 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-2 rounded-full bg-primary transition-all duration-500 ease-out"
          style={{ width: `${score}%` }}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        {items.map(({ label, key, points }) => {
          const done = isDone(liveData, key);
          return (
            <span
              key={key}
              className={`rounded-full px-2.5 py-1 text-xs font-medium transition-all duration-300 ${
                done
                  ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              {done ? "✓" : `+${points}%`} {label}
            </span>
          );
        })}
      </div>
    </div>
  );
}
