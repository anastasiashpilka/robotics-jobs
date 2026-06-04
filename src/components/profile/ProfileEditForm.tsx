"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { UserProfile } from "@/lib/db/schema";

const SKILL_SUGGESTIONS = [
  "ROS2", "ROS1", "C++", "Python", "Computer Vision", "SLAM",
  "Motion Planning", "Machine Learning", "Embedded Systems",
  "Sensor Fusion", "PyTorch", "CUDA", "Docker", "Linux", "OpenCV",
];

export default function ProfileEditForm({
  initialData,
}: {
  initialData: UserProfile | null;
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [skills, setSkills] = useState<string[]>(initialData?.skills ?? []);
  const [skillInput, setSkillInput] = useState("");

  function addSkill(skill: string) {
    const trimmed = skill.trim();
    if (trimmed && !skills.includes(trimmed)) {
      setSkills((prev) => [...prev, trimmed]);
    }
    setSkillInput("");
  }

  function removeSkill(skill: string) {
    setSkills((prev) => prev.filter((s) => s !== skill));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));

    await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        headline: data.headline || null,
        location: data.location || null,
        bio: data.bio || null,
        githubUrl: data.githubUrl || null,
        linkedinUrl: data.linkedinUrl || null,
        isOpenToWork: data.isOpenToWork === "on",
        skills,
      }),
    });

    setSaving(false);
    router.push("/dashboard");
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="flex items-center gap-3 rounded-lg border bg-teal-50 px-4 py-3">
        <input
          type="checkbox"
          id="isOpenToWork"
          name="isOpenToWork"
          defaultChecked={initialData?.isOpenToWork ?? false}
          className="h-4 w-4 accent-teal-600"
        />
        <label htmlFor="isOpenToWork" className="text-sm font-medium">
          Open to work
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Headline" name="headline" defaultValue={initialData?.headline ?? ""} placeholder="e.g. Robotics Engineer" />
        <Field label="Location" name="location" defaultValue={initialData?.location ?? ""} placeholder="e.g. San Francisco, CA" />
        <Field label="GitHub URL" name="githubUrl" defaultValue={initialData?.githubUrl ?? ""} placeholder="https://github.com/…" type="url" />
        <Field label="LinkedIn URL" name="linkedinUrl" defaultValue={initialData?.linkedinUrl ?? ""} placeholder="https://linkedin.com/in/…" type="url" />
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium">Bio</label>
        <textarea
          name="bio"
          rows={3}
          defaultValue={initialData?.bio ?? ""}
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
  label, name, defaultValue, placeholder, type = "text",
}: {
  label: string; name: string; defaultValue: string; placeholder: string; type?: string;
}) {
  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block text-sm font-medium">{label}</label>
      <input
        id={name}
        name={name}
        type={type}
        defaultValue={defaultValue}
        placeholder={placeholder}
        className="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-teal-500"
      />
    </div>
  );
}
