"use client";

import { useState } from "react";
import {
  Sparkles,
  FileText,
  MessageSquare,
  X,
  TrendingUp,
  CheckCircle,
  AlertCircle,
  Pencil,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  Wand2,
  Loader2,
} from "lucide-react";

type Question = { question: string; type: "technical" | "behavioral"; tip: string };

type Props = {
  jobId: string;
  jobTitle: string;
  companyName: string;
  matchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  salaryBenchmark: { median: number | null; min: number | null; max: number | null; count: number };
  currency: string;
};

type ModalState =
  | { type: "none" }
  | { type: "cover-letter"; loading: boolean; content: string }
  | { type: "interview-questions"; loading: boolean; questions: Question[] };

const REFINE_CHIPS = ["Shorter", "More confident", "Stronger opening", "Less formal"];

function getCurrencySymbol(c: string) {
  const map: Record<string, string> = { USD: "$", EUR: "€", GBP: "£", UAH: "₴" };
  return map[c] ?? "$";
}

function fmt(n: number) {
  return `${Math.round(n / 1000)}k`;
}

export default function JobPrep({
  jobId,
  jobTitle,
  companyName,
  matchScore,
  matchedSkills,
  missingSkills,
  salaryBenchmark,
  currency,
}: Props) {
  const [modal, setModal] = useState<ModalState>({ type: "none" });
  const [isEditing, setIsEditing] = useState(false);
  const [editDraft, setEditDraft] = useState("");
  const [refineInput, setRefineInput] = useState("");
  const [refining, setRefining] = useState(false);
  const [copied, setCopied] = useState(false);
  const [openTips, setOpenTips] = useState<Set<number>>(new Set());
  const [error, setError] = useState<string | null>(null);

  const sym = getCurrencySymbol(currency);
  const circumference = 2 * Math.PI * 20;
  const dash = (matchScore / 100) * circumference;

  const scoreColor =
    matchScore >= 70 ? "text-green-600" : matchScore >= 40 ? "text-amber-600" : "text-red-500";
  const scoreRingColor =
    matchScore >= 70 ? "stroke-green-500" : matchScore >= 40 ? "stroke-amber-500" : "stroke-red-400";

  function closeModal() {
    setModal({ type: "none" });
    setIsEditing(false);
    setEditDraft("");
    setRefineInput("");
    setRefining(false);
    setCopied(false);
    setOpenTips(new Set());
    setError(null);
  }

  async function generate(type: "cover-letter" | "interview-questions") {
    setError(null);
    setModal(
      type === "cover-letter"
        ? { type: "cover-letter", loading: true, content: "" }
        : { type: "interview-questions", loading: true, questions: [] }
    );
    setIsEditing(false);
    setOpenTips(new Set());

    const res = await fetch("/api/jobs/prep", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobId, type }),
    });

    const data = await res.json();

    if (!res.ok) {
      setError(data.error ?? "Something went wrong");
      setModal({ type: "none" });
      return;
    }

    if (type === "cover-letter") {
      setModal({ type: "cover-letter", loading: false, content: data.content ?? "" });
    } else {
      setModal({ type: "interview-questions", loading: false, questions: data.questions ?? [] });
    }
  }

  async function handleRefine() {
    if (modal.type !== "cover-letter" || !refineInput.trim() || refining) return;
    setError(null);
    setRefining(true);

    const res = await fetch("/api/jobs/prep", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jobId,
        type: "refine-cover-letter",
        currentContent: modal.content,
        instruction: refineInput,
      }),
    });

    const data = await res.json();
    setRefining(false);

    if (!res.ok) {
      setError(data.error ?? "Refinement failed");
      return;
    }

    setModal({ type: "cover-letter", loading: false, content: data.content ?? modal.content });
    setRefineInput("");
  }

  function handleCopy(text: string) {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function saveEdit() {
    if (modal.type !== "cover-letter") return;
    setModal({ type: "cover-letter", loading: false, content: editDraft });
    setIsEditing(false);
  }

  function toggleTip(i: number) {
    setOpenTips((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  }

  return (
    <>
      {/* ── Prep card ─────────────────────────────────────────── */}
      <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/5 to-background p-5">
        <div className="mb-4 flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-semibold">Your job fit</h3>
        </div>

        {/* Score ring */}
        <div className="mb-4 flex items-center gap-4">
          <div className="relative flex h-14 w-14 shrink-0 items-center justify-center">
            <svg className="absolute inset-0 -rotate-90" viewBox="0 0 48 48">
              <circle cx="24" cy="24" r="20" fill="none" stroke="currentColor" strokeWidth="4" className="text-muted/30" />
              <circle
                cx="24" cy="24" r="20" fill="none"
                strokeWidth="4" strokeLinecap="round"
                strokeDasharray={`${dash} ${circumference}`}
                className={scoreRingColor}
              />
            </svg>
            <span className={`text-sm font-bold ${scoreColor}`}>{matchScore}%</span>
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">
              {matchScore >= 70 ? "Strong match" : matchScore >= 40 ? "Partial match" : "Weak match"}
            </p>
            <p className="text-xs text-muted-foreground">
              {matchedSkills.length} of {matchedSkills.length + missingSkills.length} required skills
            </p>
          </div>
        </div>

        {matchedSkills.length > 0 && (
          <div className="mb-3">
            <p className="mb-1.5 flex items-center gap-1 text-xs font-medium text-green-600">
              <CheckCircle className="h-3 w-3" /> You have
            </p>
            <div className="flex flex-wrap gap-1">
              {matchedSkills.slice(0, 6).map((s) => (
                <span key={s} className="rounded-full bg-green-100 px-2 py-0.5 text-[11px] font-medium text-green-700">{s}</span>
              ))}
            </div>
          </div>
        )}

        {missingSkills.length > 0 && (
          <div className="mb-4">
            <p className="mb-1.5 flex items-center gap-1 text-xs font-medium text-amber-600">
              <AlertCircle className="h-3 w-3" /> Skills gap
            </p>
            <div className="flex flex-wrap gap-1">
              {missingSkills.map((s) => (
                <span key={s} className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 ring-1 ring-amber-200">{s}</span>
              ))}
            </div>
          </div>
        )}

        {salaryBenchmark.median && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-border bg-card px-3 py-2.5 text-xs">
            <TrendingUp className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
            <div>
              <p className="font-semibold text-foreground">
                Market: {sym}{fmt(salaryBenchmark.min!)} – {sym}{fmt(salaryBenchmark.max!)}
              </p>
              <p className="text-muted-foreground">
                Median {sym}{fmt(salaryBenchmark.median)} · {salaryBenchmark.count} similar roles
              </p>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-2">
          <button
            onClick={() => generate("cover-letter")}
            className="flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <FileText className="h-4 w-4" />
            Generate cover letter
          </button>
          <button
            onClick={() => generate("interview-questions")}
            className="flex items-center justify-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
          >
            <MessageSquare className="h-4 w-4" />
            Interview prep — 5 questions
          </button>
          {error && modal.type === "none" && (
            <div className="flex items-start gap-1.5 rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-xs text-red-600">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {error}
            </div>
          )}
        </div>
      </div>

      {/* ── Modal ─────────────────────────────────────────────── */}
      {modal.type !== "none" && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={(e) => { if (e.target === e.currentTarget) closeModal(); }}
        >
          <div className="flex w-full max-w-3xl flex-col rounded-2xl border border-border bg-card shadow-2xl" style={{ maxHeight: "calc(100vh - 6rem)" }}>

            {/* Header */}
            <div className="flex shrink-0 items-center justify-between border-b border-border px-6 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                  {modal.type === "cover-letter"
                    ? <FileText className="h-4 w-4 text-primary" />
                    : <MessageSquare className="h-4 w-4 text-primary" />}
                </div>
                <div>
                  <h2 className="text-sm font-semibold leading-tight">
                    {modal.type === "cover-letter" ? "Cover letter" : "Interview prep"}
                  </h2>
                  <p className="text-[11px] text-muted-foreground leading-tight">
                    {jobTitle} · {companyName}
                  </p>
                </div>
              </div>
              <button
                onClick={closeModal}
                className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5">

              {/* ── Loading ── */}
              {modal.loading ? (
                <div className="flex flex-col items-center gap-4 py-16">
                  <div className="relative">
                    <div className="h-12 w-12 animate-spin rounded-full border-2 border-primary/20 border-t-primary" />
                    <Sparkles className="absolute inset-0 m-auto h-5 w-5 text-primary/60" />
                  </div>
                  <div className="space-y-1 text-center">
                    <p className="text-sm font-medium text-foreground">
                      {modal.type === "cover-letter" ? "Crafting your cover letter…" : "Preparing your questions…"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {modal.type === "cover-letter"
                        ? "Tailoring it to your profile and this role"
                        : `Building role-specific questions for ${jobTitle}`}
                    </p>
                  </div>
                </div>

              ) : modal.type === "cover-letter" ? (
                /* ── Cover letter ── */
                <div className="space-y-4">

                  {/* Document area */}
                  {isEditing ? (
                    <textarea
                      value={editDraft}
                      onChange={(e) => setEditDraft(e.target.value)}
                      className="w-full min-h-[340px] resize-none rounded-xl border border-border bg-background px-5 py-5 text-sm leading-7 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
                    />
                  ) : (
                    <div className={`relative rounded-xl border border-border bg-background px-6 py-6 shadow-sm transition-opacity duration-200 ${refining ? "opacity-40 pointer-events-none" : ""}`}>
                      {refining && (
                        <div className="absolute inset-0 flex items-center justify-center rounded-xl">
                          <div className="flex items-center gap-2 rounded-full bg-card px-4 py-2 shadow-lg border border-border">
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                            <span className="text-xs font-medium text-foreground">Refining…</span>
                          </div>
                        </div>
                      )}
                      <div className="space-y-4">
                        {modal.content.split(/\n\n+/).filter(Boolean).map((para, i) => (
                          <p key={i} className="text-sm leading-7 text-foreground">{para}</p>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Action row */}
                  <div className="flex items-center gap-2">
                    {isEditing ? (
                      <>
                        <button
                          onClick={saveEdit}
                          className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                        >
                          <Check className="h-3 w-3" /> Save
                        </button>
                        <button
                          onClick={() => setIsEditing(false)}
                          className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => handleCopy(modal.content)}
                          className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted"
                        >
                          {copied ? <Check className="h-3 w-3 text-green-500" /> : <Copy className="h-3 w-3" />}
                          {copied ? "Copied!" : "Copy"}
                        </button>
                        <button
                          onClick={() => { setEditDraft(modal.content); setIsEditing(true); }}
                          className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted"
                        >
                          <Pencil className="h-3 w-3" /> Edit
                        </button>
                        <button
                          onClick={() => generate("cover-letter")}
                          className="ml-auto flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted"
                          title="Regenerate"
                        >
                          <RotateCcw className="h-3 w-3" /> Regenerate
                        </button>
                      </>
                    )}
                  </div>

                  {/* Refine with AI */}
                  {!isEditing && (
                    <div className="rounded-xl border border-primary/20 bg-primary/[0.04] p-4">
                      <div className="mb-3 flex items-center gap-1.5">
                        <Wand2 className="h-3.5 w-3.5 text-primary" />
                        <span className="text-xs font-semibold text-primary">Refine with AI</span>
                      </div>

                      {/* Quick chips */}
                      <div className="mb-3 flex flex-wrap gap-1.5">
                        {REFINE_CHIPS.map((chip) => (
                          <button
                            key={chip}
                            onClick={() => setRefineInput(refineInput === chip ? "" : chip)}
                            className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all ${
                              refineInput === chip
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
                            }`}
                          >
                            {chip}
                          </button>
                        ))}
                      </div>

                      {error && (
                        <div className="mb-2 flex items-start gap-1.5 rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-xs text-red-600">
                          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          {error}
                        </div>
                      )}
                      {/* Custom input + submit */}
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={refineInput}
                          onChange={(e) => setRefineInput(e.target.value)}
                          onKeyDown={(e) => e.key === "Enter" && handleRefine()}
                          placeholder="Or describe what to improve…"
                          className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
                        />
                        <button
                          onClick={handleRefine}
                          disabled={!refineInput.trim() || refining}
                          className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-40"
                        >
                          {refining
                            ? <Loader2 className="h-3 w-3 animate-spin" />
                            : <Wand2 className="h-3 w-3" />}
                          Refine
                        </button>
                      </div>
                    </div>
                  )}
                </div>

              ) : (
                /* ── Interview questions ── */
                <div className="space-y-3">
                  <p className="pb-1 text-xs text-muted-foreground">
                    {modal.questions.filter((q) => q.type === "technical").length} technical ·{" "}
                    {modal.questions.filter((q) => q.type === "behavioral").length} behavioral
                  </p>

                  {modal.questions.map((q, i) => (
                    <div key={i} className="overflow-hidden rounded-xl border border-border bg-card">
                      <div className="flex items-start gap-3.5 p-4">
                        {/* Number badge */}
                        <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                          q.type === "technical" ? "bg-blue-100 text-blue-700" : "bg-purple-100 text-purple-700"
                        }`}>
                          {i + 1}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium leading-relaxed text-foreground">
                            {q.question}
                          </p>

                          <div className="mt-2.5 flex items-center justify-between gap-2">
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ring-1 ${
                              q.type === "technical"
                                ? "bg-blue-50 text-blue-700 ring-blue-200"
                                : "bg-purple-50 text-purple-700 ring-purple-200"
                            }`}>
                              {q.type}
                            </span>

                            <button
                              onClick={() => toggleTip(i)}
                              className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
                            >
                              Interviewer tip
                              {openTips.has(i)
                                ? <ChevronUp className="h-3 w-3" />
                                : <ChevronDown className="h-3 w-3" />}
                            </button>
                          </div>

                          {openTips.has(i) && (
                            <div className="mt-3 rounded-lg border border-amber-100 bg-amber-50 px-3 py-2.5">
                              <p className="text-[11px] leading-relaxed text-amber-800">{q.tip}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}

                  <button
                    onClick={() => generate("interview-questions")}
                    className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-xl border border-border py-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted"
                  >
                    <RotateCcw className="h-3 w-3" /> Regenerate questions
                  </button>
                </div>
              )}

            </div>
          </div>
        </div>
      )}
    </>
  );
}
