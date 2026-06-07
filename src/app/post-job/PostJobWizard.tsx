"use client";

import { useState, useEffect, useRef, useTransition } from "react";
import {
  Sparkles, Clock, Users, Star, Check, MapPin, Globe, Wifi, Plus, X,
  Building2, Briefcase,
} from "lucide-react";

const EXPERIENCE_LEVELS = ["intern", "junior", "mid", "senior", "lead", "staff"] as const;
const EMPLOYMENT_TYPES = ["full-time", "part-time", "contract", "internship"] as const;
const JOB_CATEGORIES = ["software", "hardware", "research", "operations", "design"] as const;
const ROBOTICS_TAGS = [
  "ROS2", "ROS1", "C++", "Python", "Computer Vision", "SLAM", "Motion Planning",
  "Machine Learning", "Embedded Systems", "Sensor Fusion", "Path Planning",
  "Simulation", "Gazebo", "MuJoCo", "Isaac Sim", "PyTorch", "CUDA", "Docker",
  "Kubernetes", "Linux", "MATLAB", "OpenCV", "Reinforcement Learning",
] as const;
const PREDEFINED_TAG_SET = new Set<string>(ROBOTICS_TAGS);

const STEPS = [
  { label: "Company info" },
  { label: "Job details" },
  { label: "Skills & tags" },
  { label: "Application link" },
  { label: "Preview" },
];

const BASE_INPUT =
  "w-full rounded-lg border bg-muted/40 px-3 py-2 text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 min-h-[44px]";

const inputCls = (error?: string) =>
  `${BASE_INPUT} ${
    error
      ? "border-red-500 focus:ring-red-500/50"
      : "border-input focus:ring-primary"
  }`;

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

interface LocationSuggestion {
  label: string;
  value: string;
  count: number;
  type: "country" | "city" | "remote";
}

// ─── Validators ──────────────────────────────────────────────────────────────

function isValidUrl(val: string): boolean {
  try {
    new URL(val);
    return true;
  } catch {
    return false;
  }
}

function isValidEmail(val: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
}

function isGibberish(val: string): boolean {
  const s = val.trim().toLowerCase();
  if (/([a-z])\1{2,}/.test(s)) return true;
  const lettersOnly = s.replace(/[^a-z]/g, "");
  if (lettersOnly.length > 4 && !/[aeiou]/.test(lettersOnly)) return true;
  const noSpace = s.replace(/\s/g, "");
  if (noSpace.length >= 6 && new Set(noSpace).size / noSpace.length < 0.35) return true;
  return false;
}

function validateStep(step: number, form: FormState): Record<string, string> {
  const e: Record<string, string> = {};

  switch (step) {
    case 0:
      if (!form.companyName.trim())
        e.companyName = "Company name is required.";
      else if (form.companyName.trim().length < 2)
        e.companyName = "Company name is too short.";
      else if (isGibberish(form.companyName))
        e.companyName = "Enter a real company name.";
      if (form.companyLogoUrl && !isValidUrl(form.companyLogoUrl))
        e.companyLogoUrl = "Enter a valid URL (e.g. https://example.com/logo.png).";
      if (form.companyWebsite && !isValidUrl(form.companyWebsite))
        e.companyWebsite = "Enter a valid URL (e.g. https://company.com).";
      break;

    case 1:
      if (!form.title.trim())
        e.title = "Job title is required.";
      else if (form.title.trim().length < 3)
        e.title = "Job title is too short.";
      else if (isGibberish(form.title))
        e.title = "Enter a real job title (e.g. \"Senior ROS2 Engineer\").";
      if (!form.location.trim())
        e.location = "Location is required.";
      else if (form.location.trim().length < 2)
        e.location = "Location is too short.";
      else if (!/[a-zA-Z]/.test(form.location))
        e.location = "Location must contain letters.";
      else if (isGibberish(form.location))
        e.location = "Enter a real location (e.g. \"Boston, MA\" or \"Remote\").";
      if (!form.description.trim())
        e.description = "Description is required.";
      else if (form.description.trim().length < 20)
        e.description = "Description must be at least 20 characters.";
      else if (isGibberish(form.description))
        e.description = "Description appears to contain invalid text.";
      if (form.salaryMin || form.salaryMax) {
        const min = Number(form.salaryMin);
        const max = Number(form.salaryMax);
        if (form.salaryMin && (isNaN(min) || min < 0))
          e.salaryMin = "Enter a positive number.";
        if (form.salaryMax && (isNaN(max) || max < 0))
          e.salaryMax = "Enter a positive number.";
        if (form.salaryMin && form.salaryMax && !isNaN(min) && !isNaN(max) && max < min)
          e.salaryMax = "Max must be ≥ min salary.";
      }
      break;

    case 2:
      if (!form.tags.length && !form.categories.length)
        e.skills = "Select at least one category or skill.";
      break;

    case 3:
      if (!form.applyUrl.trim())
        e.applyUrl = "Apply URL is required.";
      else if (!isValidUrl(form.applyUrl))
        e.applyUrl = "Enter a valid URL (e.g. https://company.com/apply).";
      if (!form.contactEmail.trim())
        e.contactEmail = "Contact email is required.";
      else if (!isValidEmail(form.contactEmail))
        e.contactEmail = "Enter a valid email address.";
      break;

    case 4:
      break; // preview — nothing to validate
  }

  return e;
}

function stepComplete(step: number, form: FormState): boolean {
  switch (step) {
    case 0: return form.companyName.trim().length > 0;
    case 1:
      return (
        form.title.trim().length > 0 &&
        form.location.trim().length > 0 &&
        form.description.trim().length > 0
      );
    case 2: return form.tags.length > 0 || form.categories.length > 0;
    case 3: return isValidUrl(form.applyUrl) && isValidEmail(form.contactEmail);
    case 4: return true;
    default: return false;
  }
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function FormLabel({ children }: { children: React.ReactNode }) {
  return (
    <label className="mb-1 block text-sm font-medium text-foreground">
      {children}
    </label>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="mt-1.5 flex items-center gap-1.5 text-xs text-red-400">
      <span className="shrink-0">⚠</span>
      {message}
    </p>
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
      className={`min-h-[36px] rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-muted/40 text-muted-foreground hover:border-primary/50 hover:text-foreground"
      }`}
    >
      {label}
    </button>
  );
}

function LocationCombobox({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (v: string) => void;
  error?: string;
}) {
  const [suggestions, setSuggestions] = useState<LocationSuggestion[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const skipFetch = useRef(false);

  useEffect(() => {
    if (skipFetch.current) {
      skipFetch.current = false;
      return;
    }
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (value.trim().length < 2) {
      setSuggestions([]);
      setIsOpen(false);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/locations?q=${encodeURIComponent(value.trim())}`);
        if (res.ok) {
          const data: LocationSuggestion[] = await res.json();
          setSuggestions(data);
          setIsOpen(data.length > 0);
          setHighlighted(0);
        }
      } catch {
        /* silent on network error */
      }
    }, 250);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [value]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleSelect = (val: string) => {
    skipFetch.current = true;
    onChange(val);
    setIsOpen(false);
    setSuggestions([]);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlighted((h) => Math.min(h + 1, suggestions.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlighted((h) => Math.max(h - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (suggestions[highlighted]) handleSelect(suggestions[highlighted].value);
    } else if (e.key === "Escape") {
      setIsOpen(false);
    }
  };

  const TypeIcon = ({ type }: { type: LocationSuggestion["type"] }) => {
    if (type === "remote") return <Wifi className="h-3.5 w-3.5 text-primary" />;
    if (type === "country") return <Globe className="h-3.5 w-3.5 text-muted-foreground" />;
    return <MapPin className="h-3.5 w-3.5 text-muted-foreground" />;
  };

  return (
    <div ref={containerRef} className="relative">
      <input
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setIsOpen(true);
        }}
        onKeyDown={handleKeyDown}
        onFocus={() => {
          if (value.trim().length >= 2 && suggestions.length > 0) setIsOpen(true);
        }}
        className={inputCls(error)}
        placeholder="Boston, MA"
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded={isOpen}
      />
      {isOpen && suggestions.length > 0 && (
        <ul className="absolute z-50 mt-1 max-h-56 w-full overflow-auto rounded-lg border border-border bg-popover shadow-lg">
          {suggestions.map((s, i) => (
            <li
              key={s.value}
              className={`flex cursor-pointer items-center gap-2.5 px-3 py-2 text-sm transition-colors ${
                i === highlighted
                  ? "bg-primary/10 text-foreground"
                  : "text-foreground hover:bg-muted/50"
              }`}
              onMouseDown={() => handleSelect(s.value)}
              onMouseEnter={() => setHighlighted(i)}
            >
              <TypeIcon type={s.type} />
              <span className="flex-1 truncate">{s.label}</span>
              <span className="shrink-0 text-xs text-muted-foreground">
                {s.count} {s.count === 1 ? "job" : "jobs"}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ─── Preview card ─────────────────────────────────────────────────────────────

function JobPreview({ form }: { form: FormState }) {
  const customTags = form.tags.filter((t) => !PREDEFINED_TAG_SET.has(t));
  const predefinedSelectedTags = form.tags.filter((t) => PREDEFINED_TAG_SET.has(t));

  const salaryLabel = (() => {
    if (form.salaryMin && form.salaryMax)
      return `$${Number(form.salaryMin).toLocaleString()} – $${Number(form.salaryMax).toLocaleString()} / yr`;
    if (form.salaryMin)
      return `From $${Number(form.salaryMin).toLocaleString()} / yr`;
    if (form.salaryMax)
      return `Up to $${Number(form.salaryMax).toLocaleString()} / yr`;
    return null;
  })();

  return (
    <div className="rounded-2xl border border-border bg-card overflow-hidden">
      {/* Header */}
      <div className="border-b border-border bg-muted/30 px-6 py-4">
        <div className="flex items-center gap-3">
          {form.companyLogoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={form.companyLogoUrl}
              alt={form.companyName}
              className="h-10 w-10 rounded-lg object-contain border border-border bg-background"
            />
          ) : (
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-muted">
              <Building2 className="h-5 w-5 text-muted-foreground" />
            </div>
          )}
          <div>
            <p className="text-sm font-semibold text-foreground">
              {form.companyName || "Your Company"}
            </p>
            {form.companyWebsite && (
              <p className="text-xs text-muted-foreground truncate max-w-[200px]">
                {form.companyWebsite.replace(/^https?:\/\//, "")}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="px-6 py-5 space-y-4">
        {/* Title + meta */}
        <div>
          <h3 className="text-xl font-bold text-foreground">
            {form.title || "Job Title"}
          </h3>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              {form.location || "Location"}
            </span>
            {form.isRemote && (
              <span className="rounded-full bg-green-100 px-2 py-0.5 text-[11px] font-medium text-green-700">
                Remote OK
              </span>
            )}
            <span className="flex items-center gap-1">
              <Briefcase className="h-3 w-3" />
              {form.employmentType.replace(/-/g, " ").replace(/^\w/, (c) => c.toUpperCase())}
            </span>
            <span className="capitalize">{form.experienceLevel}</span>
          </div>
          {salaryLabel && (
            <p className="mt-1.5 text-sm font-medium text-foreground">{salaryLabel}</p>
          )}
        </div>

        {/* Description preview */}
        {form.description && (
          <div>
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
              Description
            </p>
            <p className="text-sm leading-6 text-foreground whitespace-pre-line">
              {form.description.length > 400
                ? form.description.slice(0, 400) + "…"
                : form.description}
            </p>
          </div>
        )}

        {/* Categories */}
        {form.categories.length > 0 && (
          <div>
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
              Category
            </p>
            <div className="flex flex-wrap gap-1.5">
              {form.categories.map((cat) => (
                <span
                  key={cat}
                  className="rounded-full border border-border px-2.5 py-0.5 text-xs font-medium capitalize text-foreground"
                >
                  {cat}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Tags */}
        {form.tags.length > 0 && (
          <div>
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
              Skills &amp; Technologies
            </p>
            <div className="flex flex-wrap gap-1.5">
              {[...predefinedSelectedTags, ...customTags].map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Apply button (visual only) */}
        <div className="pt-2">
          <div className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground opacity-60 cursor-default select-none">
            Apply Now
            <span className="text-xs opacity-70">(preview)</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main wizard ──────────────────────────────────────────────────────────────

export default function PostJobWizard({ userCount }: { userCount: number }) {
  const audienceLabel =
    userCount >= 1000
      ? `${Math.floor(userCount / 100) * 100}+ robotics engineers`
      : userCount > 0
      ? `${userCount} registered engineers`
      : "Growing robotics community";

  const PERKS = [
    { icon: Users, label: audienceLabel },
    { icon: Clock, label: "Live within 24 hours" },
    { icon: Star, label: "30-day featured listing" },
    { icon: Sparkles, label: "Free to post" },
  ];

  const [form, setForm] = useState<FormState>(INITIAL);
  const [currentStep, setCurrentStep] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [validated, setValidated] = useState(false);
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [isPending, startTransition] = useTransition();

  // Custom tag input state
  const [customTagInput, setCustomTagInput] = useState("");
  const customTagInputRef = useRef<HTMLInputElement>(null);

  const customTags = form.tags.filter((t) => !PREDEFINED_TAG_SET.has(t));
  const MAX_CUSTOM_TAGS = 5;

  function addCustomTag() {
    const tag = customTagInput.trim();
    if (!tag) return;
    if (form.tags.includes(tag)) {
      setCustomTagInput("");
      return;
    }
    if (customTags.length >= MAX_CUSTOM_TAGS) return;
    setForm((prev) => ({ ...prev, tags: [...prev.tags, tag] }));
    setCustomTagInput("");
    customTagInputRef.current?.focus();
  }

  function removeCustomTag(tag: string) {
    setForm((prev) => ({ ...prev, tags: prev.tags.filter((t) => t !== tag) }));
  }

  // Live-clear errors as user fixes fields
  useEffect(() => {
    if (validated) {
      setErrors(validateStep(currentStep, form));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, validated, currentStep]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const toggle = (field: "categories" | "tags", value: string) =>
    setForm((prev) => ({
      ...prev,
      [field]: prev[field].includes(value)
        ? prev[field].filter((v) => v !== value)
        : [...prev[field], value],
    }));

  const goToStep = (i: number) => {
    setValidated(false);
    setErrors({});
    setCurrentStep(i);
  };

  const handleNext = () => {
    const errs = validateStep(currentStep, form);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      setValidated(true);
      return;
    }
    setValidated(false);
    setErrors({});
    setCurrentStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Validate all steps before final submit
    for (let i = 0; i < 4; i++) {
      const errs = validateStep(i, form);
      if (Object.keys(errs).length > 0) {
        setErrors(errs);
        setValidated(true);
        goToStep(i);
        return;
      }
    }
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
        setCurrentStep(0);
        setErrors({});
        setValidated(false);
      } catch (err) {
        setStatus("error");
        setErrorMsg(err instanceof Error ? err.message : "Something went wrong");
      }
    });
  };

  const completed = STEPS.map((_, i) => stepComplete(i, form));

  return (
    <div className="md:flex md:h-[calc(100dvh-4rem)] md:overflow-hidden">
      {/* Left panel */}
      <div className="shrink-0 bg-muted/30 md:w-72 md:overflow-y-auto md:border-r md:border-border lg:w-80">
        <div className="px-6 py-12 sm:px-10 md:px-8 md:py-14 lg:px-10">
          <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10">
            <Sparkles className="h-6 w-6 text-primary" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Post a Job
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Reach thousands of robotics engineers worldwide. Listings are free,
            reviewed within 24 hours, and stay live for 30 days.
          </p>

          <ul className="mt-8 space-y-3">
            {PERKS.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-3">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                  <Icon className="h-3.5 w-3.5 text-primary" />
                </div>
                <span className="text-sm text-muted-foreground">{label}</span>
              </li>
            ))}
          </ul>

          <div className="mt-10">
            <p className="mb-5 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              What you&apos;ll fill in
            </p>
            <ol className="relative space-y-0">
              {STEPS.map((step, i) => {
                const done = completed[i];
                const active = currentStep === i;
                return (
                  <li
                    key={i}
                    className="relative flex cursor-pointer items-start gap-3 pb-7 last:pb-0"
                    onClick={() => goToStep(i)}
                  >
                    {i < STEPS.length - 1 && (
                      <div className="absolute left-[13.5px] top-7 bottom-0 w-px overflow-hidden bg-border">
                        <div
                          className="w-full bg-primary transition-all duration-500 ease-in-out"
                          style={{ height: done ? "100%" : "0%" }}
                        />
                      </div>
                    )}
                    <div
                      key={`${i}-${done}`}
                      className={[
                        "relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors duration-300",
                        done
                          ? "bg-primary text-primary-foreground step-complete-circle"
                          : active
                          ? "border-2 border-primary bg-background text-primary"
                          : "border border-border bg-background text-muted-foreground",
                      ].join(" ")}
                    >
                      {done ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <span className="text-xs font-bold">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                      )}
                    </div>
                    <div
                      className={[
                        "flex-1 rounded-lg px-2 py-0.5 transition-colors duration-300",
                        done ? "bg-primary/10" : "",
                      ].join(" ")}
                    >
                      <span
                        className={[
                          "text-sm transition-colors duration-300",
                          active
                            ? "font-medium text-foreground"
                            : done
                            ? "text-foreground"
                            : "text-muted-foreground",
                        ].join(" ")}
                      >
                        {step.label}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>

      {/* Right panel */}
      <div className="flex-1 md:overflow-y-auto">
        <div className="mx-auto max-w-2xl px-6 py-12 sm:px-10 md:px-10 md:py-14">
          {status === "success" ? (
            <div className="rounded-xl border border-teal-200 bg-teal-50 p-8 text-center">
              <div className="mb-3 text-4xl">✓</div>
              <h2 className="text-xl font-semibold text-teal-800">Job submitted!</h2>
              <p className="mt-2 text-teal-700">
                We&apos;ll review your listing and activate it within 24 hours.
                Check your email for confirmation.
              </p>
              <button
                onClick={() => setStatus("idle")}
                className="mt-6 text-sm text-teal-600 underline hover:text-teal-800"
              >
                Submit another listing
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              <div key={currentStep} className="step-enter space-y-6">
                {/* Step header */}
                <div className="border-b border-border pb-4">
                  <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    Step {currentStep + 1} of {STEPS.length}
                  </p>
                  <h2 className="text-2xl font-bold text-foreground">
                    {STEPS[currentStep].label}
                  </h2>
                </div>

                {/* ── Step 0: Company ── */}
                {currentStep === 0 && (
                  <div className="space-y-4">
                    <div>
                      <FormLabel>Company name *</FormLabel>
                      <input
                        value={form.companyName}
                        onChange={(e) => set("companyName", e.target.value)}
                        className={inputCls(errors.companyName)}
                        placeholder="Boston Dynamics"
                      />
                      <FieldError message={errors.companyName} />
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <FormLabel>
                          Logo URL{" "}
                          <span className="font-normal text-muted-foreground">(optional)</span>
                        </FormLabel>
                        <input
                          type="url"
                          value={form.companyLogoUrl}
                          onChange={(e) => set("companyLogoUrl", e.target.value)}
                          className={inputCls(errors.companyLogoUrl)}
                          placeholder="https://example.com/logo.png"
                        />
                        <FieldError message={errors.companyLogoUrl} />
                      </div>
                      <div>
                        <FormLabel>
                          Website{" "}
                          <span className="font-normal text-muted-foreground">(optional)</span>
                        </FormLabel>
                        <input
                          type="url"
                          value={form.companyWebsite}
                          onChange={(e) => set("companyWebsite", e.target.value)}
                          className={inputCls(errors.companyWebsite)}
                          placeholder="https://company.com"
                        />
                        <FieldError message={errors.companyWebsite} />
                      </div>
                    </div>
                  </div>
                )}

                {/* ── Step 1: Job details ── */}
                {currentStep === 1 && (
                  <div className="space-y-4">
                    <div>
                      <FormLabel>Job title *</FormLabel>
                      <input
                        value={form.title}
                        onChange={(e) => set("title", e.target.value)}
                        className={inputCls(errors.title)}
                        placeholder="Senior ROS2 Engineer"
                      />
                      <FieldError message={errors.title} />
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <FormLabel>Location *</FormLabel>
                        <LocationCombobox
                          value={form.location}
                          onChange={(v) => set("location", v)}
                          error={errors.location}
                        />
                        <FieldError message={errors.location} />
                      </div>
                      <div className="flex items-end pb-0.5">
                        <label className="flex cursor-pointer select-none items-center gap-2">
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
                        <FormLabel>Experience level *</FormLabel>
                        <select
                          value={form.experienceLevel}
                          onChange={(e) => set("experienceLevel", e.target.value)}
                          className={inputCls()}
                        >
                          {EXPERIENCE_LEVELS.map((l) => (
                            <option key={l} value={l}>
                              {l.charAt(0).toUpperCase() + l.slice(1)}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <FormLabel>Employment type *</FormLabel>
                        <select
                          value={form.employmentType}
                          onChange={(e) => set("employmentType", e.target.value)}
                          className={inputCls()}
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
                      <FormLabel>Description *</FormLabel>
                      <textarea
                        rows={8}
                        value={form.description}
                        onChange={(e) => set("description", e.target.value)}
                        className={`${inputCls(errors.description)} resize-y font-mono text-sm`}
                        placeholder="Describe the role, responsibilities, requirements, and what makes this opportunity exciting..."
                      />
                      <FieldError message={errors.description} />
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <FormLabel>
                          Salary min{" "}
                          <span className="font-normal text-muted-foreground">(USD/yr, optional)</span>
                        </FormLabel>
                        <input
                          type="number"
                          min={0}
                          step={1000}
                          value={form.salaryMin}
                          onChange={(e) => set("salaryMin", e.target.value)}
                          className={inputCls(errors.salaryMin)}
                          placeholder="120000"
                        />
                        <FieldError message={errors.salaryMin} />
                      </div>
                      <div>
                        <FormLabel>
                          Salary max{" "}
                          <span className="font-normal text-muted-foreground">(USD/yr, optional)</span>
                        </FormLabel>
                        <input
                          type="number"
                          min={0}
                          step={1000}
                          value={form.salaryMax}
                          onChange={(e) => set("salaryMax", e.target.value)}
                          className={inputCls(errors.salaryMax)}
                          placeholder="180000"
                        />
                        <FieldError message={errors.salaryMax} />
                      </div>
                    </div>
                  </div>
                )}

                {/* ── Step 2: Skills & tags ── */}
                {currentStep === 2 && (
                  <div className="space-y-6">
                    {errors.skills && (
                      <div className="rounded-lg border border-red-800 bg-red-950/30 px-4 py-3 text-sm text-red-400">
                        ⚠ {errors.skills}
                      </div>
                    )}
                    <div className="space-y-3">
                      <h3 className="text-sm font-semibold text-foreground">Category</h3>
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
                    </div>
                    <div className="space-y-3">
                      <h3 className="text-sm font-semibold text-foreground">
                        Skills &amp; Technologies
                      </h3>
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
                    </div>

                    {/* Custom tags */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-foreground">
                          Custom tags
                        </h3>
                        <span className="text-xs text-muted-foreground">
                          {customTags.length}/{MAX_CUSTOM_TAGS} added
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Add specific technologies not listed above (e.g. Jetson Nano, ROS Noetic, Arm Cortex).
                      </p>
                      <div className="flex gap-2">
                        <input
                          ref={customTagInputRef}
                          type="text"
                          value={customTagInput}
                          onChange={(e) => setCustomTagInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              addCustomTag();
                            }
                          }}
                          disabled={customTags.length >= MAX_CUSTOM_TAGS}
                          placeholder={
                            customTags.length >= MAX_CUSTOM_TAGS
                              ? "Max 5 custom tags reached"
                              : "e.g. Jetson Nano"
                          }
                          className={`${inputCls()} flex-1 disabled:cursor-not-allowed disabled:opacity-50`}
                          maxLength={40}
                        />
                        <button
                          type="button"
                          onClick={addCustomTag}
                          disabled={
                            !customTagInput.trim() || customTags.length >= MAX_CUSTOM_TAGS
                          }
                          className="flex min-h-[44px] items-center gap-1.5 rounded-lg border border-border bg-muted/40 px-4 text-sm font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Plus className="h-4 w-4" />
                          Add
                        </button>
                      </div>
                      {customTags.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {customTags.map((tag) => (
                            <span
                              key={tag}
                              className="flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-sm font-medium text-primary"
                            >
                              {tag}
                              <button
                                type="button"
                                onClick={() => removeCustomTag(tag)}
                                className="rounded-full hover:text-primary/60"
                                aria-label={`Remove ${tag}`}
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* ── Step 3: Application link ── */}
                {currentStep === 3 && (
                  <div className="space-y-4">
                    <div>
                      <FormLabel>Apply URL *</FormLabel>
                      <input
                        type="url"
                        value={form.applyUrl}
                        onChange={(e) => set("applyUrl", e.target.value)}
                        className={inputCls(errors.applyUrl)}
                        placeholder="https://company.com/careers/apply"
                      />
                      <FieldError message={errors.applyUrl} />
                    </div>
                    <div>
                      <FormLabel>
                        Contact email *{" "}
                        <span className="font-normal text-muted-foreground">
                          (private — for admin review only, not shown publicly)
                        </span>
                      </FormLabel>
                      <input
                        type="email"
                        value={form.contactEmail}
                        onChange={(e) => set("contactEmail", e.target.value)}
                        className={inputCls(errors.contactEmail)}
                        placeholder="jobs@company.com"
                      />
                      <FieldError message={errors.contactEmail} />
                    </div>
                  </div>
                )}

                {/* ── Step 4: Preview ── */}
                {currentStep === 4 && (
                  <div className="space-y-4">
                    <p className="text-sm text-muted-foreground">
                      This is how your listing will appear to candidates. Confirm everything looks right before submitting.
                    </p>
                    <JobPreview form={form} />
                  </div>
                )}
              </div>

              {/* Server error */}
              {status === "error" && (
                <p className="mt-6 rounded-lg border border-red-800 bg-red-950/30 px-4 py-3 text-sm text-red-400">
                  {errorMsg}
                </p>
              )}

              {/* Navigation */}
              <div className="mt-8 flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => goToStep(currentStep - 1)}
                  className={[
                    "min-h-[44px] rounded-lg border border-border px-5 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground",
                    currentStep === 0 ? "invisible" : "",
                  ].join(" ")}
                >
                  Back
                </button>

                {currentStep < STEPS.length - 1 ? (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="min-h-[44px] rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                  >
                    Next →
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={isPending}
                    className="min-h-[44px] rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isPending ? "Submitting…" : "Submit listing for review"}
                  </button>
                )}
              </div>

              <p className="mt-3 text-center text-sm text-muted-foreground">
                Free listings are reviewed within 24 hours and stay live for 30 days.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
