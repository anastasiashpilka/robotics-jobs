"use client";

import { useState, useTransition } from "react";

const EXPERIENCE_LEVELS = ["intern", "junior", "mid", "senior", "lead", "staff"] as const;
const EMPLOYMENT_TYPES = ["full-time", "part-time", "contract", "internship"] as const;
const JOB_CATEGORIES = ["software", "hardware", "research", "operations", "design"] as const;
const ROBOTICS_TAGS = [
  "ROS2", "ROS1", "C++", "Python", "Computer Vision", "SLAM", "Motion Planning",
  "Machine Learning", "Embedded Systems", "Sensor Fusion", "Path Planning",
  "Simulation", "Gazebo", "MuJoCo", "Isaac Sim", "PyTorch", "CUDA", "Docker",
  "Kubernetes", "Linux", "MATLAB", "OpenCV", "Reinforcement Learning",
] as const;

const INPUT =
  "w-full rounded-lg border border-input bg-muted/40 px-3 py-2 text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary min-h-[44px]";

interface FormState {
  companyName: string;
  companyLogoUrl: string;
  companyWebsite: string;
  title: string;
  location: string;
  isRemote: boolean;
  description: string;
  salaryMin: string;
  salaryMax: string;
  experienceLevel: string;
  employmentType: string;
  categories: string[];
  tags: string[];
  applyUrl: string;
  contactEmail: string;
}

const INITIAL: FormState = {
  companyName: "",
  companyLogoUrl: "",
  companyWebsite: "",
  title: "",
  location: "",
  isRemote: false,
  description: "",
  salaryMin: "",
  salaryMax: "",
  experienceLevel: "mid",
  employmentType: "full-time",
  categories: [],
  tags: [],
  applyUrl: "",
  contactEmail: "",
};

function Label({ children }: { children: React.ReactNode }) {
  return (
    <label className="block text-sm font-medium text-foreground mb-1">
      {children}
    </label>
  );
}

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-lg font-semibold text-foreground border-b border-border pb-2">
      {children}
    </h2>
  );
}

function TogglePill({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-3 py-1.5 text-sm font-medium border transition-colors min-h-[36px] ${
        active
          ? "bg-primary border-primary text-primary-foreground"
          : "bg-muted/40 border-border text-muted-foreground hover:border-primary/50 hover:text-foreground"
      }`}
    >
      {label}
    </button>
  );
}

export default function PostJobForm() {
  const [form, setForm] = useState<FormState>(INITIAL);
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [isPending, startTransition] = useTransition();

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const toggle = (field: "categories" | "tags", value: string) =>
    setForm((prev) => ({
      ...prev,
      [field]: prev[field].includes(value)
        ? prev[field].filter((v) => v !== value)
        : [...prev[field], value],
    }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    startTransition(async () => {
      try {
        const res = await fetch("/api/jobs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...form,
            salaryMin: form.salaryMin ? parseInt(form.salaryMin, 10) : null,
            salaryMax: form.salaryMax ? parseInt(form.salaryMax, 10) : null,
          }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error((data as { error?: string }).error ?? "Submission failed");
        }
        setStatus("success");
        setForm(INITIAL);
      } catch (err) {
        setStatus("error");
        setErrorMsg(err instanceof Error ? err.message : "Something went wrong");
      }
    });
  };

  if (status === "success") {
    return (
      <div className="rounded-xl border border-teal-200 bg-teal-50 p-8 text-center">
        <div className="text-4xl mb-3">✓</div>
        <h2 className="text-xl font-semibold text-teal-800">Job submitted!</h2>
        <p className="mt-2 text-teal-700">
          We&apos;ll review your listing and activate it within 24 hours. Check
          your email for confirmation.
        </p>
        <button
          onClick={() => setStatus("idle")}
          className="mt-6 text-sm text-teal-600 underline hover:text-teal-800"
        >
          Submit another listing
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-10">
      {/* Company */}
      <section className="space-y-4">
        <SectionHeading>Company</SectionHeading>
        <div>
          <Label>Company name *</Label>
          <input
            required
            value={form.companyName}
            onChange={(e) => set("companyName", e.target.value)}
            className={INPUT}
            placeholder="Boston Dynamics"
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label>
              Logo URL{" "}
              <span className="text-muted-foreground font-normal">(optional)</span>
            </Label>
            <input
              type="url"
              value={form.companyLogoUrl}
              onChange={(e) => set("companyLogoUrl", e.target.value)}
              className={INPUT}
              placeholder="https://example.com/logo.png"
            />
          </div>
          <div>
            <Label>
              Website{" "}
              <span className="text-muted-foreground font-normal">(optional)</span>
            </Label>
            <input
              type="url"
              value={form.companyWebsite}
              onChange={(e) => set("companyWebsite", e.target.value)}
              className={INPUT}
              placeholder="https://company.com"
            />
          </div>
        </div>
      </section>

      {/* Job details */}
      <section className="space-y-4">
        <SectionHeading>Job Details</SectionHeading>
        <div>
          <Label>Job title *</Label>
          <input
            required
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            className={INPUT}
            placeholder="Senior ROS2 Engineer"
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label>Location *</Label>
            <input
              required
              value={form.location}
              onChange={(e) => set("location", e.target.value)}
              className={INPUT}
              placeholder="Boston, MA"
            />
          </div>
          <div className="flex items-end pb-0.5">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={form.isRemote}
                onChange={(e) => set("isRemote", e.target.checked)}
                className="h-4 w-4 rounded border-input bg-muted accent-primary"
              />
              <span className="text-sm font-medium text-zinc-300">Remote OK</span>
            </label>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label>Experience level *</Label>
            <select
              required
              value={form.experienceLevel}
              onChange={(e) => set("experienceLevel", e.target.value)}
              className={INPUT}
            >
              {EXPERIENCE_LEVELS.map((l) => (
                <option key={l} value={l}>
                  {l.charAt(0).toUpperCase() + l.slice(1)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label>Employment type *</Label>
            <select
              required
              value={form.employmentType}
              onChange={(e) => set("employmentType", e.target.value)}
              className={INPUT}
            >
              {EMPLOYMENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t.replace(/-/g, " ").replace(/^\w/, (c) => c.toUpperCase())}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <Label>Description *</Label>
          <textarea
            required
            rows={8}
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            className={`${INPUT} font-mono text-sm resize-y sm:rows-12`}
            placeholder="Describe the role, responsibilities, requirements, and what makes this opportunity exciting..."
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label>
              Salary min{" "}
              <span className="text-muted-foreground font-normal">(USD/yr, optional)</span>
            </Label>
            <input
              type="number"
              min={0}
              step={1000}
              value={form.salaryMin}
              onChange={(e) => set("salaryMin", e.target.value)}
              className={INPUT}
              placeholder="120000"
            />
          </div>
          <div>
            <Label>
              Salary max{" "}
              <span className="text-muted-foreground font-normal">(USD/yr, optional)</span>
            </Label>
            <input
              type="number"
              min={0}
              step={1000}
              value={form.salaryMax}
              onChange={(e) => set("salaryMax", e.target.value)}
              className={INPUT}
              placeholder="180000"
            />
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="space-y-3">
        <SectionHeading>Category</SectionHeading>
        <div className="flex flex-wrap gap-2">
          {JOB_CATEGORIES.map((cat) => (
            <TogglePill
              key={cat}
              label={cat.charAt(0).toUpperCase() + cat.slice(1)}
              active={form.categories.includes(cat)}
              onClick={() => toggle("categories", cat)}
            />
          ))}
        </div>
      </section>

      {/* Tags */}
      <section className="space-y-3">
        <SectionHeading>Skills &amp; Technologies</SectionHeading>
        <div className="flex flex-wrap gap-2">
          {ROBOTICS_TAGS.map((tag) => (
            <TogglePill
              key={tag}
              label={tag}
              active={form.tags.includes(tag)}
              onClick={() => toggle("tags", tag)}
            />
          ))}
        </div>
      </section>

      {/* Application */}
      <section className="space-y-4">
        <SectionHeading>Application</SectionHeading>
        <div>
          <Label>Apply URL *</Label>
          <input
            required
            type="url"
            value={form.applyUrl}
            onChange={(e) => set("applyUrl", e.target.value)}
            className={INPUT}
            placeholder="https://company.com/careers/apply"
          />
        </div>
        <div>
          <Label>
            Contact email *{" "}
            <span className="text-muted-foreground font-normal">
              (private — for admin review only, not shown publicly)
            </span>
          </Label>
          <input
            required
            type="email"
            value={form.contactEmail}
            onChange={(e) => set("contactEmail", e.target.value)}
            className={INPUT}
            placeholder="jobs@company.com"
          />
        </div>
      </section>

      {status === "error" && (
        <p className="rounded-lg border border-red-800 bg-red-950/30 px-4 py-3 text-sm text-red-400">
          {errorMsg}
        </p>
      )}

      <div className="space-y-3">
        <button
          type="submit"
          disabled={isPending}
          className="w-full rounded-lg bg-primary px-6 py-3 font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors min-h-[48px]"
        >
          {isPending ? "Submitting…" : "Submit listing for review"}
        </button>
        <p className="text-center text-sm text-muted-foreground">
          Free listings are reviewed within 24 hours and stay live for 30 days.
        </p>
      </div>
    </form>
  );
}
