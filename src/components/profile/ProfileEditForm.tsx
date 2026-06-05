"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { UserProfile } from "@/lib/db/schema";
import type { LiveProfileData } from "./ProfileEditContainer";

const SKILL_SUGGESTIONS = [
  "ROS2", "ROS1", "C++", "Python", "Computer Vision", "SLAM",
  "Motion Planning", "Machine Learning", "Embedded Systems",
  "Sensor Fusion", "PyTorch", "CUDA", "Docker", "Linux", "OpenCV",
];

export default function ProfileEditForm({
  initialData,
  onDataChange,
}: {
  initialData: UserProfile | null;
  onDataChange?: (data: LiveProfileData) => void;
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [headline, setHeadline] = useState(initialData?.headline ?? "");
  const [location, setLocation] = useState(initialData?.location ?? "");
  const [bio, setBio] = useState(initialData?.bio ?? "");
  const [githubUrl, setGithubUrl] = useState(initialData?.githubUrl ?? "");
  const [linkedinUrl, setLinkedinUrl] = useState(initialData?.linkedinUrl ?? "");
  const [skills, setSkills] = useState<string[]>(initialData?.skills ?? []);
  const [skillInput, setSkillInput] = useState("");

  function notify(patch: Partial<LiveProfileData> = {}) {
    onDataChange?.({ headline, location, bio, githubUrl, linkedinUrl, skills, ...patch });
  }

  function addSkill(skill: string) {
    const trimmed = skill.trim();
    if (trimmed && !skills.includes(trimmed)) {
      const next = [...skills, trimmed];
      setSkills(next);
      notify({ skills: next });
    }
    setSkillInput("");
  }

  function removeSkill(skill: string) {
    const next = skills.filter((s) => s !== skill);
    setSkills(next);
    notify({ skills: next });
  }

  async function handleSubmit(e: { preventDefault(): void; currentTarget: HTMLFormElement }) {
    e.preventDefault();
    setSaving(true);
    const isOpenToWork =
      (e.currentTarget.elements.namedItem("isOpenToWork") as HTMLInputElement)?.checked ?? false;

    await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        headline: headline || null,
        location: location || null,
        bio: bio || null,
        githubUrl: githubUrl || null,
        linkedinUrl: linkedinUrl || null,
        isOpenToWork,
        skills,
      }),
    });

    setSaving(false);
    router.push("/dashboard");
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="flex items-center gap-3 rounded-lg border bg-teal-50 px-4 py-3 dark:bg-teal-900/20">
        <input
          type="checkbox"
          id="isOpenToWork"
          name="isOpenToWork"
          defaultChecked={initialData?.isOpenToWork ?? false}
          className="h-4 w-4 accent-teal-600"
        />
        <label htmlFor="isOpenToWork" className="text-sm font-medium text-teal-900 dark:text-teal-100">
          Open to work
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Headline"
          id="headline"
          value={headline}
          onChange={(v) => { setHeadline(v); notify({ headline: v }); }}
          placeholder="e.g. Robotics Engineer"
        />
        <Field
          label="Location"
          id="location"
          value={location}
          onChange={(v) => { setLocation(v); notify({ location: v }); }}
          placeholder="e.g. San Francisco, CA"
        />
        <Field
          label="GitHub URL"
          id="githubUrl"
          type="url"
          value={githubUrl}
          onChange={(v) => { setGithubUrl(v); notify({ githubUrl: v }); }}
          placeholder="https://github.com/…"
        />
        <Field
          label="LinkedIn URL"
          id="linkedinUrl"
          type="url"
          value={linkedinUrl}
          onChange={(v) => { setLinkedinUrl(v); notify({ linkedinUrl: v }); }}
          placeholder="https://linkedin.com/in/…"
        />
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium">Bio</label>
        <textarea
          name="bio"
          rows={3}
          value={bio}
          onChange={(e) => { setBio(e.target.value); notify({ bio: e.target.value }); }}
          placeholder="Brief description of your background and goals…"
          className="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-teal-500"
        />
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium">Skills</label>
        <div className="mb-2 flex flex-wrap gap-2">
          {skills.map((s) => (
            <span
              key={s}
              className="flex items-center gap-1 rounded-full bg-teal-100 px-3 py-0.5 text-xs font-medium text-teal-800"
            >
              {s}
              <button
                type="button"
                onClick={() => removeSkill(s)}
                className="ml-0.5 text-teal-600 hover:text-teal-900"
              >
                ×
              </button>
            </span>
          ))}
        </div>
        <input
          value={skillInput}
          onChange={(e) => setSkillInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") { e.preventDefault(); addSkill(skillInput); }
          }}
          placeholder="Type a skill and press Enter…"
          className="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-teal-500"
        />
        <div className="mt-2 flex flex-wrap gap-1.5">
          {SKILL_SUGGESTIONS.filter((s) => !skills.includes(s)).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => addSkill(s)}
              className="rounded-full border px-2.5 py-0.5 text-xs text-muted-foreground hover:border-teal-500 hover:text-teal-700"
            >
              + {s}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-3 pt-2">
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
        >
          {saving ? "Saving…" : "Save profile"}
        </button>
        <button
          type="button"
          onClick={() => router.back()}
          className="rounded-lg border px-5 py-2.5 text-sm font-semibold transition-colors hover:bg-muted"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

function Field({
  label,
  id,
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  label: string;
  id: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  type?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">{label}</label>
      <input
        id={id}
        name={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-teal-500"
      />
    </div>
  );
}
