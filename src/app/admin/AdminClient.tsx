"use client";

import { useState, useTransition, useMemo, useRef, useEffect } from "react";
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform } from "framer-motion";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import {
  BarChart3,
  Briefcase,
  Building2,
  Users,
  Bell,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Clock,
  Trash2,
  Star,
  ToggleLeft,
  ToggleRight,
  ExternalLink,
  Search,
  Send,
  Bot,
  CheckCheck,
  XCircle,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { clsx } from "clsx";
import type { AdminStats, AdminJob, AdminAlert, AdminUser, AdminCompany } from "@/lib/queries/admin";
import type { SyncLog } from "@/lib/db/schema";
import {
  adminToggleJobActive,
  adminToggleJobFeatured,
  adminDeleteJob,
  adminApproveJob,
  adminRejectJob,
  adminTriggerSync,
  adminTriggerDigest,
  adminDeleteUser,
  adminUpdateCompany,
  adminToggleCompanyFeatured,
} from "./actions";

/* ─────────────────────────────────────────────────────────
 * ADMIN ANIMATION STORYBOARD
 *
 * Robotics-professional: crisp springs, purposeful motion.
 * Animations confirm state and guide attention — never decorate.
 *
 * Page mount:
 *    0ms   header fades in, slides down 10px
 *   80ms   tab bar enters
 *  160ms   initial tab content enters (y 14 → 0)
 *
 * Tab switch (AnimatePresence mode="wait"):
 *    0ms   exit: opacity → 0, y → -8 (140ms ease-in)
 *  140ms   enter: y 14 → 0, opacity 0 → 1 (spring stiffness 420)
 *
 * Overview — stat cards (stagger by index):
 *   delay = i × 50ms, y 10 → 0, opacity 0 → 1
 *   number: spring count-up from 0 (stiffness 100, damping 18)
 *
 * Overview — source cards (stagger):
 *   baseDelay 250ms + i × 40ms, y 8 → 0
 *   green dots: pulse ring 1.5s repeat (scale 1→2.5, opacity 0.7→0)
 *   yellow dots: pulse ring 2s repeat (scale 1→2.2, opacity 0.5→0)
 *
 * Overview — pending alert (if present):
 *   enter: y -8 → 0, opacity 0 → 1
 *   ring glow: boxShadow orange pulse, 2.2s repeat
 *
 * Jobs — pending queue:
 *   cards stagger: y 10 → 0, delay = i × 70ms
 *   expand panel: height 0 → auto, opacity 0 → 1 (280ms cubic)
 *   reject form:  height 0 → auto, opacity 0 → 1 (220ms cubic)
 *
 * Jobs — table rows:
 *   first 20: opacity 0 → 1, stagger 25ms × i
 *
 * Sync / Alerts — table rows:
 *   first 15: opacity 0 → 1, stagger 20ms × i
 * ───────────────────────────────────────────────────────── */

const ADMIN_SPRINGS = {
  tab:    { type: "spring" as const, stiffness: 420, damping: 38 },
  card:   { type: "spring" as const, stiffness: 300, damping: 28 },
  row:    { type: "spring" as const, stiffness: 360, damping: 32 },
  number: { stiffness: 100, damping: 18 },
};

const STAT_CARD_CFG = {
  stagger: 0.05,   // seconds between stat cards
  offsetY: 10,     // px slide-up distance
};

const SOURCE_CARD_CFG = {
  stagger:   0.04,
  offsetY:   8,
  baseDelay: 0.25,
};

const PENDING_ROW_CFG = {
  stagger:  0.07,
  offsetY:  10,
};

const TABLE_ROW_CFG = {
  stagger:     0.025,
  maxAnimated: 20,
};

const SYNC_ROW_CFG = {
  stagger:     0.02,
  maxAnimated: 15,
};

// ── Domain constants ───────────────────────────────────────────────────────────

type Tab = "overview" | "jobs" | "users" | "companies" | "sync" | "alerts";

const SOURCE_COLORS: Record<string, string> = {
  greenhouse: "bg-green-100 text-green-700 border-green-200",
  lever: "bg-blue-100 text-blue-700 border-blue-200",
  ashby: "bg-purple-100 text-purple-700 border-purple-200",
  jsearch: "bg-orange-100 text-orange-700 border-orange-200",
  adzuna: "bg-pink-100 text-pink-700 border-pink-200",
  direct: "bg-teal-100 text-teal-700 border-teal-200",
};

const SOURCE_LABELS: Record<string, string> = {
  greenhouse: "Greenhouse",
  lever: "Lever",
  ashby: "Ashby",
  jsearch: "JSearch",
  adzuna: "Adzuna",
  direct: "Direct",
};

const REJECT_PRESETS = [
  "Please add more detail about the role's responsibilities and requirements — the description is too vague for candidates to evaluate the opportunity.",
  "The apply URL appears to be broken or leads to a 404. Please verify the link and resubmit.",
  "This role doesn't appear to be robotics or automation-related. RoboJobs is a niche board focused on robotics engineering positions.",
  "Key information is missing from the listing (salary range, exact location, or employment type). Please complete your listing before resubmitting.",
] as const;

const SOURCES = ["greenhouse", "lever", "ashby", "jsearch", "adzuna"] as const;
const JOBS_PAGE_SIZE = 50;

// ── Root component ─────────────────────────────────────────────────────────────

type AdminClientProps = {
  stats: AdminStats;
  adminJobs: AdminJob[];
  adminAlerts: AdminAlert[];
  adminUsers: AdminUser[];
  adminCompanies: AdminCompany[];
  syncLogs: SyncLog[];
  lastSyncPerSource: SyncLog[];
};

export default function AdminClient({
  stats,
  adminJobs,
  adminAlerts,
  adminUsers,
  adminCompanies,
  syncLogs,
  lastSyncPerSource,
}: AdminClientProps) {
  const [activeTab, setActiveTab] = useState<Tab>("overview");

  const [syncResult, setSyncResult] = useState<Record<string, unknown> | null>(null);
  const [syncLoading, setSyncLoading] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [digestResult, setDigestResult] = useState<{ sent: number; skipped: number } | null>(null);
  const [digestLoading, setDigestLoading] = useState(false);
  const [digestError, setDigestError] = useState<string | null>(null);

  async function handleSync() {
    setSyncLoading(true);
    setSyncError(null);
    setSyncResult(null);
    try {
      const result = await adminTriggerSync();
      setSyncResult(result);
    } catch (e) {
      setSyncError(e instanceof Error ? e.message : String(e));
    } finally {
      setSyncLoading(false);
    }
  }

  async function handleDigest() {
    setDigestLoading(true);
    setDigestError(null);
    setDigestResult(null);
    try {
      const result = await adminTriggerDigest();
      setDigestResult(result);
    } catch (e) {
      setDigestError(e instanceof Error ? e.message : String(e));
    } finally {
      setDigestLoading(false);
    }
  }

  const pendingCount = adminJobs.filter((j) => j.reviewStatus === "pending").length;

  const tabs = [
    { key: "overview" as Tab, label: "Overview", icon: BarChart3 },
    {
      key: "jobs" as Tab,
      label: `Jobs (${adminJobs.length})`,
      icon: Briefcase,
      badge: pendingCount > 0 ? pendingCount : undefined,
    },
    { key: "users" as Tab, label: `Users (${adminUsers.length})`, icon: Users },
    { key: "companies" as Tab, label: `Companies (${adminCompanies.length})`, icon: Building2 },
    { key: "sync" as Tab, label: "Sync Logs", icon: RefreshCw },
    { key: "alerts" as Tab, label: `Alerts (${adminAlerts.length})`, icon: Bell },
  ];

  function renderTab() {
    switch (activeTab) {
      case "overview":
        return (
          <OverviewTab
            stats={stats}
            lastSyncPerSource={lastSyncPerSource}
            syncLoading={syncLoading}
            syncError={syncError}
            syncResult={syncResult}
            digestLoading={digestLoading}
            digestError={digestError}
            digestResult={digestResult}
            onTriggerSync={handleSync}
            onTriggerDigest={handleDigest}
            onGoToJobs={() => setActiveTab("jobs")}
          />
        );
      case "jobs":
        return <JobsTab jobs={adminJobs} />;
      case "users":
        return <UsersTab users={adminUsers} />;
      case "companies":
        return <CompaniesTab companies={adminCompanies} />;
      case "sync":
        return (
          <SyncTab
            syncLogs={syncLogs}
            syncLoading={syncLoading}
            syncError={syncError}
            syncResult={syncResult}
            onTriggerSync={handleSync}
          />
        );
      case "alerts":
        return (
          <AlertsTab
            alerts={adminAlerts}
            digestLoading={digestLoading}
            digestError={digestError}
            digestResult={digestResult}
            onTriggerDigest={handleDigest}
          />
        );
    }
  }

  return (
    <div className="mx-auto max-w-screen-2xl px-6 py-8 sm:px-10">
      {/* Page header */}
      <motion.div
        className="mb-8"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...ADMIN_SPRINGS.card, delay: 0 }}
      >
        <div className="mb-1 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Bot className="h-3.5 w-3.5" />
          <span>RoboJobs</span>
          <span>/</span>
          <span>Admin</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight">Admin Dashboard</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage jobs, sync sources, and alert subscribers.
        </p>
      </motion.div>

      {/* Tab bar */}
      <motion.div
        className="mb-6 flex items-center gap-0.5 overflow-x-auto border-b border-border"
        initial={{ opacity: 0, y: -6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...ADMIN_SPRINGS.card, delay: 0.08 }}
      >
        {tabs.map(({ key, label, icon: Icon, badge }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={clsx(
              "-mb-px flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition-colors",
              activeTab === key
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
            {badge !== undefined && (
              <span className="flex h-4.5 min-w-[1.125rem] items-center justify-center rounded-full bg-orange-500 px-1 text-[10px] font-bold leading-none text-white">
                {badge}
              </span>
            )}
          </button>
        ))}
      </motion.div>

      {/* Tab content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8, transition: { duration: 0.14, ease: "easeIn" } }}
          transition={{ ...ADMIN_SPRINGS.tab }}
        >
          {renderTab()}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

// ── Overview tab ──────────────────────────────────────────────────────────────

function OverviewTab({
  stats,
  lastSyncPerSource,
  syncLoading,
  syncError,
  syncResult,
  digestLoading,
  digestError,
  digestResult,
  onTriggerSync,
  onTriggerDigest,
  onGoToJobs,
}: {
  stats: AdminStats;
  lastSyncPerSource: SyncLog[];
  syncLoading: boolean;
  syncError: string | null;
  syncResult: Record<string, unknown> | null;
  digestLoading: boolean;
  digestError: string | null;
  digestResult: { sent: number; skipped: number } | null;
  onTriggerSync: () => void;
  onTriggerDigest: () => void;
  onGoToJobs: () => void;
}) {
  const nowMs = new Date().getTime();

  return (
    <div className="space-y-10">
      {/* ── Pending alert ── */}
      {stats.pendingDirectJobs > 0 && (
        <motion.div
          className="rounded-2xl border border-orange-200 bg-orange-50/60 p-6"
          initial={{ opacity: 0, y: -8 }}
          animate={{
            opacity: 1,
            y: 0,
            boxShadow: [
              "0 0 0 0px rgba(249,115,22,0)",
              "0 0 0 6px rgba(249,115,22,0.12)",
              "0 0 0 0px rgba(249,115,22,0)",
            ],
          }}
          transition={{
            opacity: { ...ADMIN_SPRINGS.card },
            y: { ...ADMIN_SPRINGS.card },
            boxShadow: { duration: 2.2, repeat: Infinity, ease: "easeInOut", delay: 0.5 },
          }}
        >
          <div className="mb-2 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-orange-600" />
            <span className="text-sm font-semibold text-orange-900">
              {stats.pendingDirectJobs} job listing{stats.pendingDirectJobs !== 1 ? "s" : ""}{" "}
              awaiting review
            </span>
          </div>
          <p className="mb-4 text-xs leading-5 text-orange-700">
            Employers submitted {stats.pendingDirectJobs === 1 ? "a listing" : "listings"} via
            /post-job that need to be approved or rejected before going live.
          </p>
          <button
            onClick={onGoToJobs}
            className="text-xs font-semibold text-orange-800 underline-offset-2 hover:underline"
          >
            Review now →
          </button>
        </motion.div>
      )}

      {/* ── Stats ── */}
      <section>
        <SectionHeading>Overview</SectionHeading>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard
            icon={<Briefcase className="h-4 w-4" />}
            label="Active Jobs"
            value={stats.activeJobs}
            sub={`${stats.totalJobs - stats.activeJobs} inactive`}
            accent="primary"
            animDelay={STAT_CARD_CFG.stagger * 0}
          />
          <StatCard
            icon={<Building2 className="h-4 w-4" />}
            label="Companies"
            value={stats.totalCompanies}
            animDelay={STAT_CARD_CFG.stagger * 1}
          />
          <StatCard
            icon={<Users className="h-4 w-4" />}
            label="Registered Users"
            value={stats.totalUsers}
            animDelay={STAT_CARD_CFG.stagger * 2}
          />
          <StatCard
            icon={<Bell className="h-4 w-4" />}
            label="Verified Alerts"
            value={stats.verifiedAlerts}
            sub={`${stats.totalAlerts} total subscribers`}
            animDelay={STAT_CARD_CFG.stagger * 3}
          />
          <StatCard
            icon={<Briefcase className="h-4 w-4" />}
            label="Total Jobs"
            value={stats.totalJobs}
            animDelay={STAT_CARD_CFG.stagger * 4}
          />
          {stats.pendingDirectJobs > 0 ? (
            <StatCard
              icon={<AlertCircle className="h-4 w-4" />}
              label="Pending Review"
              value={stats.pendingDirectJobs}
              accent="warning"
              onClick={onGoToJobs}
              animDelay={STAT_CARD_CFG.stagger * 5}
            />
          ) : (
            <StatCard
              icon={<CheckCircle2 className="h-4 w-4" />}
              label="Pending Review"
              value={0}
              accent="success"
              sub="Queue is clear"
              animDelay={STAT_CARD_CFG.stagger * 5}
            />
          )}
        </div>
      </section>

      {/* ── Data sources ── */}
      <section>
        <SectionHeading>Data Sources</SectionHeading>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {SOURCES.map((source, index) => {
            const log = lastSyncPerSource.find((l) => l.source === source);
            const hasError = !!log?.error;
            const ageMs = log?.startedAt ? nowMs - new Date(log.startedAt).getTime() : null;
            const isRecent = ageMs !== null && ageMs < 5 * 60 * 60 * 1000;
            const dotClass = hasError
              ? "bg-red-400"
              : !log
              ? "bg-muted-foreground/25"
              : isRecent
              ? "bg-green-400"
              : "bg-yellow-400";

            const showGreenPulse = isRecent && !hasError;
            const showYellowPulse = !hasError && !!log && !isRecent;

            return (
              <motion.div
                key={source}
                className="rounded-xl border border-border bg-card p-4"
                initial={{ opacity: 0, y: SOURCE_CARD_CFG.offsetY }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  ...ADMIN_SPRINGS.card,
                  delay: SOURCE_CARD_CFG.baseDelay + index * SOURCE_CARD_CFG.stagger,
                }}
              >
                <div className="mb-3 flex items-center justify-between">
                  <span
                    className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium ${SOURCE_COLORS[source]}`}
                  >
                    {SOURCE_LABELS[source]}
                  </span>
                  {/* Status dot with optional pulse ring */}
                  <span className="relative inline-flex h-2 w-2 items-center justify-center">
                    {showGreenPulse && (
                      <motion.span
                        className="absolute h-2 w-2 rounded-full bg-green-400"
                        animate={{ scale: [1, 2.6, 1], opacity: [0.7, 0, 0.7] }}
                        transition={{
                          duration: 1.5,
                          repeat: Infinity,
                          ease: "easeOut",
                          times: [0, 0.6, 1],
                        }}
                      />
                    )}
                    {showYellowPulse && (
                      <motion.span
                        className="absolute h-2 w-2 rounded-full bg-yellow-400"
                        animate={{ scale: [1, 2.2, 1], opacity: [0.5, 0, 0.5] }}
                        transition={{
                          duration: 2,
                          repeat: Infinity,
                          ease: "easeOut",
                          times: [0, 0.6, 1],
                        }}
                      />
                    )}
                    <span className={`relative h-2 w-2 rounded-full ${dotClass}`} />
                  </span>
                </div>
                {log ? (
                  <>
                    <p className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(log.startedAt!), { addSuffix: true })}
                    </p>
                    {hasError ? (
                      <p className="mt-1 text-xs font-medium text-red-600">Error</p>
                    ) : (
                      <p className="mt-1 text-xs font-medium text-foreground">
                        +{log.jobsAdded ?? 0} added
                      </p>
                    )}
                  </>
                ) : (
                  <p className="text-xs text-muted-foreground">Never synced</p>
                )}
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* ── Actions ── */}
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...ADMIN_SPRINGS.card, delay: 0.5 }}
      >
        <SectionHeading>Actions</SectionHeading>
        <div className="flex flex-wrap gap-3">
          <ActionButton
            onClick={onTriggerSync}
            loading={syncLoading}
            icon={<RefreshCw className="h-4 w-4" />}
            label="Trigger Sync"
            loadingLabel="Syncing…"
            variant="primary"
          />
          <ActionButton
            onClick={onTriggerDigest}
            loading={digestLoading}
            icon={<Send className="h-4 w-4" />}
            label="Send Digest"
            loadingLabel="Sending…"
            variant="secondary"
          />
        </div>

        <AnimatePresence>
          {syncError && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <ErrorBanner>{syncError}</ErrorBanner>
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {syncResult && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ ...ADMIN_SPRINGS.card }}
            >
              <SyncResultCards data={syncResult} />
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {digestError && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <ErrorBanner>{digestError}</ErrorBanner>
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {digestResult && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ ...ADMIN_SPRINGS.card }}
              className="mt-4 flex gap-3"
            >
              <MiniStat value={digestResult.sent} label="Sent" color="green" />
              <MiniStat value={digestResult.skipped} label="Skipped" />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.section>
    </div>
  );
}

// ── Jobs tab ──────────────────────────────────────────────────────────────────

function JobsTab({ jobs }: { jobs: AdminJob[] }) {
  const [search, setSearch] = useState("");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [rejectingJobId, setRejectingJobId] = useState<string | null>(null);
  const [rejectNote, setRejectNote] = useState("");
  const [expandedDescId, setExpandedDescId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const pendingJobs = useMemo(
    () => jobs.filter((j) => j.reviewStatus === "pending"),
    [jobs]
  );

  const nonPendingJobs = useMemo(
    () => jobs.filter((j) => j.reviewStatus !== "pending"),
    [jobs]
  );

  const filtered = useMemo(() => {
    let result = nonPendingJobs;
    if (sourceFilter !== "all") result = result.filter((j) => j.source === sourceFilter);
    if (statusFilter === "active") result = result.filter((j) => j.isActive);
    if (statusFilter === "inactive") result = result.filter((j) => !j.isActive);
    if (statusFilter === "featured") result = result.filter((j) => j.isFeatured);
    if (statusFilter === "rejected")
      result = result.filter((j) => j.reviewStatus === "rejected");
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (j) =>
          j.title.toLowerCase().includes(q) ||
          (j.companyName?.toLowerCase().includes(q) ?? false)
      );
    }
    return result;
  }, [nonPendingJobs, search, sourceFilter, statusFilter]);

  const totalPages = Math.ceil(filtered.length / JOBS_PAGE_SIZE);
  const paged = filtered.slice(page * JOBS_PAGE_SIZE, (page + 1) * JOBS_PAGE_SIZE);

  function resetPage() {
    setPage(0);
  }

  function handleToggleActive(jobId: string, current: boolean) {
    startTransition(async () => {
      await adminToggleJobActive(jobId, !current);
    });
  }

  function handleToggleFeatured(jobId: string, current: boolean) {
    startTransition(async () => {
      await adminToggleJobFeatured(jobId, !current);
    });
  }

  function handleDelete(jobId: string) {
    if (confirmDelete !== jobId) {
      setConfirmDelete(jobId);
      return;
    }
    setConfirmDelete(null);
    startTransition(async () => {
      await adminDeleteJob(jobId);
    });
  }

  function handleApprove(jobId: string) {
    startTransition(async () => {
      await adminApproveJob(jobId);
    });
  }

  function openReject(jobId: string) {
    setRejectingJobId(jobId);
    setRejectNote("");
  }

  function closeReject() {
    setRejectingJobId(null);
    setRejectNote("");
  }

  function handleRejectSubmit(jobId: string) {
    if (!rejectNote.trim()) return;
    const note = rejectNote.trim();
    closeReject();
    startTransition(async () => {
      await adminRejectJob(jobId, note);
    });
  }

  return (
    <div className="space-y-8">
      {/* ── Pending Review Queue ── */}
      {pendingJobs.length > 0 && (
        <section>
          <div className="mb-4 flex items-center gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              Pending Review
            </h2>
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-orange-500 px-1.5 text-[10px] font-bold text-white">
              {pendingJobs.length}
            </span>
          </div>

          <div className="space-y-3">
            {pendingJobs.map((job, index) => (
              <motion.div
                key={job.id}
                className="overflow-hidden rounded-2xl border border-orange-200 bg-orange-50/40"
                initial={{ opacity: 0, y: PENDING_ROW_CFG.offsetY }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...ADMIN_SPRINGS.row, delay: index * PENDING_ROW_CFG.stagger }}
              >
                {/* Job info row */}
                <div className="flex items-start justify-between gap-4 p-5">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-foreground">{job.title}</span>
                      {job.companyName && (
                        <span className="text-sm text-muted-foreground">@ {job.companyName}</span>
                      )}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                      {job.location && <span>{job.location}</span>}
                      {job.isRemote && (
                        <span className="rounded bg-teal-100 px-1.5 py-0.5 text-teal-700">
                          Remote
                        </span>
                      )}
                      {job.experienceLevel && <span className="capitalize">{job.experienceLevel}</span>}
                      {job.postedAt && (
                        <span>
                          Submitted{" "}
                          {formatDistanceToNow(new Date(job.postedAt), { addSuffix: true })}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      onClick={() =>
                        setExpandedDescId((id) => (id === job.id ? null : job.id))
                      }
                      className="flex items-center gap-1 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                      {expandedDescId === job.id ? (
                        <>
                          <ChevronUp className="h-3 w-3" />
                          Hide
                        </>
                      ) : (
                        <>
                          <ChevronDown className="h-3 w-3" />
                          Preview
                        </>
                      )}
                    </button>
                    <button
                      onClick={() => handleApprove(job.id)}
                      disabled={pending}
                      className="flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-green-700 disabled:opacity-50"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      Approve
                    </button>
                    <button
                      onClick={() =>
                        rejectingJobId === job.id ? closeReject() : openReject(job.id)
                      }
                      disabled={pending}
                      className={clsx(
                        "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50",
                        rejectingJobId === job.id
                          ? "bg-destructive/10 text-destructive"
                          : "border border-border bg-background text-muted-foreground hover:border-destructive/40 hover:text-destructive"
                      )}
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Reject
                    </button>
                  </div>
                </div>

                {/* Full detail preview — animated expand */}
                <AnimatePresence>
                  {expandedDescId === job.id && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="border-t border-orange-200 bg-white">
                        {/* Meta grid */}
                        <div className="grid grid-cols-2 gap-x-8 gap-y-3 px-5 py-4 sm:grid-cols-3 lg:grid-cols-4">
                          <DetailField label="Employment Type" value={job.employmentType ?? "—"} capitalize />
                          <DetailField label="Experience" value={job.experienceLevel ?? "—"} capitalize />
                          <DetailField
                            label="Location"
                            value={
                              job.location
                                ? job.isRemote
                                  ? `${job.location} · Remote`
                                  : job.location
                                : job.isRemote
                                ? "Remote"
                                : "—"
                            }
                          />
                          <DetailField
                            label="Salary"
                            value={
                              job.salaryMin && job.salaryMax
                                ? `${job.currency ?? "USD"} ${job.salaryMin.toLocaleString()}–${job.salaryMax.toLocaleString()}`
                                : job.salaryMin
                                ? `${job.currency ?? "USD"} ${job.salaryMin.toLocaleString()}+`
                                : job.salaryMax
                                ? `Up to ${job.currency ?? "USD"} ${job.salaryMax.toLocaleString()}`
                                : "Not specified"
                            }
                          />
                          <div className="col-span-2 sm:col-span-full">
                            <p className="mb-0.5 text-[10px] font-semibold uppercase tracking-widest text-orange-600">
                              Apply URL
                            </p>
                            <a
                              href={job.applyUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="break-all text-xs text-primary hover:underline"
                            >
                              {job.applyUrl}
                            </a>
                          </div>
                        </div>

                        {(job.categories?.length ?? 0) > 0 && (
                          <div className="border-t border-orange-100 px-5 py-3">
                            <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-orange-600">
                              Categories
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {job.categories!.map((c) => (
                                <span
                                  key={c}
                                  className="rounded bg-muted px-2 py-0.5 text-xs font-medium capitalize text-foreground"
                                >
                                  {c}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {(job.tags?.length ?? 0) > 0 && (
                          <div className="border-t border-orange-100 px-5 py-3">
                            <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-orange-600">
                              Tags / Skills
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {job.tags!.map((t) => (
                                <span
                                  key={t}
                                  className="rounded border border-border bg-background px-2 py-0.5 text-xs text-muted-foreground"
                                >
                                  {t}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {job.description && (
                          <div className="border-t border-orange-100 px-5 py-4">
                            <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-orange-600">
                              Description
                            </p>
                            <div className="max-h-96 overflow-y-auto">
                              <p className="whitespace-pre-wrap text-sm leading-6 text-foreground/80">
                                {job.description}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Reject form — animated expand */}
                <AnimatePresence>
                  {rejectingJobId === job.id && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="border-t border-orange-200 bg-white px-5 py-4 space-y-3">
                        <p className="text-xs font-semibold text-muted-foreground">
                          Rejection reason — will be emailed to the employer
                        </p>
                        <select
                          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                          defaultValue=""
                          onChange={(e) => {
                            if (e.target.value) setRejectNote(e.target.value);
                          }}
                        >
                          <option value="">Use a standard reason…</option>
                          {REJECT_PRESETS.map((p, i) => (
                            <option key={i} value={p}>
                              {p.length > 80 ? p.slice(0, 80) + "…" : p}
                            </option>
                          ))}
                        </select>
                        <textarea
                          rows={4}
                          value={rejectNote}
                          onChange={(e) => setRejectNote(e.target.value)}
                          placeholder="Write a custom reason or edit the selected standard message…"
                          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                        />
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleRejectSubmit(job.id)}
                            disabled={!rejectNote.trim() || pending}
                            className="rounded-lg bg-destructive px-4 py-2 text-sm font-semibold text-destructive-foreground transition-colors hover:bg-destructive/90 disabled:opacity-40"
                          >
                            Send Rejection
                          </button>
                          <button
                            onClick={closeReject}
                            className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {/* ── All Jobs Table ── */}
      <section>
        {pendingJobs.length > 0 && (
          <SectionHeading>All Other Jobs</SectionHeading>
        )}

        {/* Controls */}
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="relative min-w-0 flex-1 sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search title or company…"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                resetPage();
              }}
              className="w-full rounded-lg border border-border bg-background py-2 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <select
            value={sourceFilter}
            onChange={(e) => {
              setSourceFilter(e.target.value);
              resetPage();
            }}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="all">All Sources</option>
            {["greenhouse", "lever", "ashby", "jsearch", "adzuna", "direct"].map((s) => (
              <option key={s} value={s}>
                {SOURCE_LABELS[s]}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              resetPage();
            }}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="featured">Featured</option>
            <option value="rejected">Rejected</option>
          </select>

          <span className="ml-auto text-sm text-muted-foreground">
            {filtered.length.toLocaleString()} job{filtered.length !== 1 ? "s" : ""}
          </span>
        </div>

        {/* Table */}
        <div className="overflow-hidden rounded-2xl border border-border">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Job
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Source
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Active
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Featured
                  </th>
                  <th className="hidden px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground md:table-cell">
                    Posted
                  </th>
                  <th className="hidden px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground sm:table-cell">
                    Views
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {paged.map((job, index) => (
                  <motion.tr
                    key={job.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: job.isActive ? 1 : 0.55 }}
                    transition={{
                      duration: 0.22,
                      delay: index < TABLE_ROW_CFG.maxAnimated ? index * TABLE_ROW_CFG.stagger : 0,
                    }}
                    className="transition-colors hover:bg-muted/20"
                  >
                    <td className="px-4 py-3">
                      <div className="min-w-0">
                        <p className="max-w-[220px] truncate font-medium text-foreground">
                          {job.title}
                        </p>
                        <div className="flex items-center gap-1.5">
                          {job.companyName && (
                            <p className="max-w-[160px] truncate text-xs text-muted-foreground">
                              {job.companyName}
                            </p>
                          )}
                          {job.reviewStatus === "rejected" && (
                            <span className="shrink-0 rounded bg-red-100 px-1 py-0.5 text-[10px] font-semibold text-red-700">
                              Rejected
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium ${SOURCE_COLORS[job.source ?? "direct"]}`}
                      >
                        {SOURCE_LABELS[job.source ?? "direct"]}
                      </span>
                    </td>

                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => handleToggleActive(job.id, !!job.isActive)}
                        disabled={pending}
                        title={job.isActive ? "Deactivate" : "Activate"}
                        className="transition-opacity hover:opacity-70 disabled:opacity-30"
                      >
                        {job.isActive ? (
                          <ToggleRight className="h-5 w-5 text-green-600" />
                        ) : (
                          <ToggleLeft className="h-5 w-5 text-muted-foreground" />
                        )}
                      </button>
                    </td>

                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => handleToggleFeatured(job.id, !!job.isFeatured)}
                        disabled={pending}
                        title={
                          job.isFeatured
                            ? "Remove from homepage featured section"
                            : "Feature on homepage — boosts visibility in search and recommendations"
                        }
                        className="transition-opacity hover:opacity-70 disabled:opacity-30"
                      >
                        <Star
                          className={clsx(
                            "h-4 w-4",
                            job.isFeatured
                              ? "fill-yellow-400 text-yellow-400"
                              : "text-muted-foreground/40"
                          )}
                        />
                      </button>
                    </td>

                    <td className="hidden px-4 py-3 text-xs text-muted-foreground md:table-cell">
                      {job.postedAt
                        ? formatDistanceToNow(new Date(job.postedAt), { addSuffix: true })
                        : "—"}
                    </td>

                    <td className="hidden px-4 py-3 text-right font-mono text-xs text-muted-foreground sm:table-cell">
                      {job.viewsCount?.toLocaleString() ?? "—"}
                    </td>

                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          href={`/jobs/${job.slug}`}
                          target="_blank"
                          className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                          title="View job"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                        <button
                          onClick={() => handleDelete(job.id)}
                          disabled={pending}
                          title={
                            confirmDelete === job.id ? "Click again to confirm" : "Delete job"
                          }
                          className={clsx(
                            "flex h-7 w-7 items-center justify-center rounded-lg transition-colors disabled:opacity-30",
                            confirmDelete === job.id
                              ? "bg-destructive text-destructive-foreground"
                              : "text-muted-foreground hover:bg-muted hover:text-destructive"
                          )}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))}

                {paged.length === 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-16 text-center text-sm text-muted-foreground"
                    >
                      No jobs match the current filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-4 flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Showing {page * JOBS_PAGE_SIZE + 1}–
              {Math.min((page + 1) * JOBS_PAGE_SIZE, filtered.length)} of{" "}
              {filtered.length.toLocaleString()}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => p - 1)}
                disabled={page === 0}
                className="rounded-lg border border-border px-3 py-1.5 text-sm transition-colors hover:bg-muted disabled:opacity-40"
              >
                Previous
              </button>
              <button
                onClick={() => setPage((p) => p + 1)}
                disabled={page >= totalPages - 1}
                className="rounded-lg border border-border px-3 py-1.5 text-sm transition-colors hover:bg-muted disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

// ── Sync tab ──────────────────────────────────────────────────────────────────

function SyncTab({
  syncLogs,
  syncLoading,
  syncError,
  syncResult,
  onTriggerSync,
}: {
  syncLogs: SyncLog[];
  syncLoading: boolean;
  syncError: string | null;
  syncResult: Record<string, unknown> | null;
  onTriggerSync: () => void;
}) {
  return (
    <div className="space-y-8">
      <div className="rounded-2xl border border-border bg-card p-6">
        <h3 className="mb-1 text-sm font-semibold">Manual Sync</h3>
        <p className="mb-5 text-xs leading-5 text-muted-foreground">
          Triggers a full sync across all 5 data sources (Greenhouse, Lever, Ashby, JSearch,
          Adzuna). The Vercel Cron runs automatically every 4 hours.
        </p>
        <ActionButton
          onClick={onTriggerSync}
          loading={syncLoading}
          icon={<RefreshCw className="h-4 w-4" />}
          label="Run Sync Now"
          loadingLabel="Syncing…"
          variant="primary"
        />
        <AnimatePresence>
          {syncError && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <ErrorBanner>{syncError}</ErrorBanner>
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {syncResult && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ ...ADMIN_SPRINGS.card }}
            >
              <SyncResultCards data={syncResult} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div>
        <SectionHeading>Recent Sync Runs</SectionHeading>
        <div className="overflow-hidden rounded-2xl border border-border">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  {["Source", "Started", "Duration", "Added", "Updated", "Skipped", "Status"].map(
                    (col, i) => (
                      <th
                        key={col}
                        className={clsx(
                          "px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground",
                          i === 0 || i === 1 || i === 6 ? "text-left" : "text-right"
                        )}
                      >
                        {col}
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {syncLogs.map((log, index) => {
                  const duration =
                    log.endedAt && log.startedAt
                      ? Math.round(
                          (new Date(log.endedAt).getTime() -
                            new Date(log.startedAt).getTime()) /
                            1000
                        )
                      : null;

                  return (
                    <motion.tr
                      key={log.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{
                        duration: 0.2,
                        delay: index < SYNC_ROW_CFG.maxAnimated ? index * SYNC_ROW_CFG.stagger : 0,
                      }}
                      className="hover:bg-muted/20"
                    >
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium ${SOURCE_COLORS[log.source] ?? "border-border bg-muted text-foreground"}`}
                        >
                          {SOURCE_LABELS[log.source] ?? log.source}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {log.startedAt
                          ? formatDistanceToNow(new Date(log.startedAt), { addSuffix: true })
                          : "—"}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-muted-foreground">
                        {duration !== null ? `${duration}s` : "—"}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-green-600">
                        +{log.jobsAdded ?? 0}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-blue-600">
                        ~{log.jobsUpdated ?? 0}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-muted-foreground">
                        {log.jobsSkipped ?? 0}
                      </td>
                      <td className="px-4 py-3">
                        {log.error ? (
                          <span className="inline-flex items-center gap-1 text-xs text-red-600">
                            <AlertCircle className="h-3 w-3" />
                            Error
                          </span>
                        ) : !log.endedAt ? (
                          <span className="text-xs text-yellow-600">Running</span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs text-green-600">
                            <CheckCircle2 className="h-3 w-3" />
                            OK
                          </span>
                        )}
                      </td>
                    </motion.tr>
                  );
                })}
                {syncLogs.length === 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-16 text-center text-sm text-muted-foreground"
                    >
                      No sync runs recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Alerts tab ─────────────────────────────────────────────────────────────────

function AlertsTab({
  alerts,
  digestLoading,
  digestError,
  digestResult,
  onTriggerDigest,
}: {
  alerts: AdminAlert[];
  digestLoading: boolean;
  digestError: string | null;
  digestResult: { sent: number; skipped: number } | null;
  onTriggerDigest: () => void;
}) {
  const verified = alerts.filter((a) => a.isVerified);
  const daily = verified.filter((a) => a.frequency === "daily");
  const weekly = verified.filter((a) => a.frequency !== "daily");

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={<Users className="h-4 w-4" />}
          label="Total Subscribers"
          value={alerts.length}
          animDelay={0}
        />
        <StatCard
          icon={<CheckCircle2 className="h-4 w-4" />}
          label="Verified"
          value={verified.length}
          accent="success"
          animDelay={0.05}
        />
        <StatCard
          icon={<Bell className="h-4 w-4" />}
          label="Daily Digests"
          value={daily.length}
          animDelay={0.1}
        />
        <StatCard
          icon={<Bell className="h-4 w-4" />}
          label="Weekly Digests"
          value={weekly.length}
          animDelay={0.15}
        />
      </div>

      <div className="rounded-2xl border border-border bg-card p-6">
        <h3 className="mb-1 text-sm font-semibold">Send Digest</h3>
        <p className="mb-5 text-xs leading-5 text-muted-foreground">
          Manually trigger a digest email to all verified subscribers. Daily alerts send
          immediately; weekly alerts only fire on Mondays when triggered via cron (but will send
          now if triggered manually).
        </p>
        <ActionButton
          onClick={onTriggerDigest}
          loading={digestLoading}
          icon={<Send className="h-4 w-4" />}
          label="Send Digest Now"
          loadingLabel="Sending…"
          variant="primary"
        />
        <AnimatePresence>
          {digestError && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <ErrorBanner>{digestError}</ErrorBanner>
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {digestResult && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ ...ADMIN_SPRINGS.card }}
              className="mt-4 flex gap-3"
            >
              <MiniStat value={digestResult.sent} label="Sent" color="green" />
              <MiniStat value={digestResult.skipped} label="Skipped" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div>
        <SectionHeading>Subscribers</SectionHeading>
        <div className="overflow-hidden rounded-2xl border border-border">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Email
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Freq
                  </th>
                  <th className="hidden px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground md:table-cell">
                    Filters
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Verified
                  </th>
                  <th className="hidden px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground lg:table-cell">
                    Last Sent
                  </th>
                  <th className="hidden px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground lg:table-cell">
                    Joined
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {alerts.map((alert, index) => {
                  let filters: Record<string, unknown> = {};
                  try {
                    filters = JSON.parse(alert.filters);
                  } catch {
                    /* malformed */
                  }
                  const filterParts: string[] = [
                    filters.query ? `"${filters.query}"` : "",
                    filters.remote ? "Remote" : "",
                    ...(Array.isArray(filters.tags) ? (filters.tags as string[]).slice(0, 3) : []),
                    ...(Array.isArray(filters.experienceLevel)
                      ? (filters.experienceLevel as string[])
                      : []),
                  ].filter(Boolean);
                  const filterSummary = filterParts.join(", ") || "—";

                  return (
                    <motion.tr
                      key={alert.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: alert.isVerified ? 1 : 0.5 }}
                      transition={{
                        duration: 0.2,
                        delay: index < SYNC_ROW_CFG.maxAnimated ? index * SYNC_ROW_CFG.stagger : 0,
                      }}
                      className="hover:bg-muted/20"
                    >
                      <td className="max-w-[180px] truncate px-4 py-3 font-mono text-xs text-foreground">
                        {alert.email}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={clsx(
                            "inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium",
                            alert.frequency === "daily"
                              ? "border-blue-200 bg-blue-50 text-blue-700"
                              : "border-purple-200 bg-purple-50 text-purple-700"
                          )}
                        >
                          {alert.frequency ?? "weekly"}
                        </span>
                      </td>
                      <td className="hidden max-w-[200px] truncate px-4 py-3 text-xs text-muted-foreground md:table-cell">
                        {filterSummary}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {alert.isVerified ? (
                          <CheckCircle2 className="mx-auto h-4 w-4 text-green-500" />
                        ) : (
                          <Clock className="mx-auto h-4 w-4 text-muted-foreground/40" />
                        )}
                      </td>
                      <td className="hidden px-4 py-3 text-xs text-muted-foreground lg:table-cell">
                        {alert.lastSentAt
                          ? formatDistanceToNow(new Date(alert.lastSentAt), { addSuffix: true })
                          : "Never"}
                      </td>
                      <td className="hidden px-4 py-3 text-xs text-muted-foreground lg:table-cell">
                        {alert.createdAt
                          ? formatDistanceToNow(new Date(alert.createdAt), { addSuffix: true })
                          : "—"}
                      </td>
                    </motion.tr>
                  );
                })}
                {alerts.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-16 text-center text-sm text-muted-foreground"
                    >
                      No subscribers yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Users tab ──────────────────────────────────────────────────────────────────

function UsersTab({ users: allUsers }: { users: AdminUser[] }) {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const filtered = useMemo(() => {
    let result = allUsers;
    if (roleFilter !== "all") result = result.filter((u) => u.role === roleFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (u) =>
          u.email?.toLowerCase().includes(q) ||
          u.name?.toLowerCase().includes(q)
      );
    }
    return result;
  }, [allUsers, search, roleFilter]);

  function handleDelete(userId: string) {
    if (confirmDelete !== userId) {
      setConfirmDelete(userId);
      return;
    }
    setConfirmDelete(null);
    startTransition(async () => {
      await adminDeleteUser(userId);
    });
  }

  const jobseekers = allUsers.filter((u) => u.role === "jobseeker").length;
  const employers = allUsers.filter((u) => u.role === "employer").length;

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          icon={<Users className="h-4 w-4" />}
          label="Total Users"
          value={allUsers.length}
          animDelay={0}
        />
        <StatCard
          icon={<Users className="h-4 w-4" />}
          label="Job Seekers"
          value={jobseekers}
          animDelay={0.05}
        />
        <StatCard
          icon={<Building2 className="h-4 w-4" />}
          label="Employers"
          value={employers}
          animDelay={0.1}
        />
      </div>

      <section>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="relative min-w-0 flex-1 sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search email or name…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border border-border bg-background py-2 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="all">All Roles</option>
            <option value="jobseeker">Job Seeker</option>
            <option value="employer">Employer</option>
          </select>
          <span className="ml-auto text-sm text-muted-foreground">
            {filtered.length.toLocaleString()} user{filtered.length !== 1 ? "s" : ""}
          </span>
        </div>

        <div className="overflow-hidden rounded-2xl border border-border">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">Email</th>
                  <th className="hidden px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground sm:table-cell">Name</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">Role</th>
                  <th className="hidden px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground md:table-cell">Joined</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">Applications</th>
                  <th className="hidden px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground sm:table-cell">Saved</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((user, index) => (
                  <motion.tr
                    key={user.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{
                      duration: 0.2,
                      delay: index < TABLE_ROW_CFG.maxAnimated ? index * TABLE_ROW_CFG.stagger : 0,
                    }}
                    className="hover:bg-muted/20"
                  >
                    <td className="px-4 py-3 font-mono text-xs text-foreground">{user.email ?? "—"}</td>
                    <td className="hidden px-4 py-3 text-xs text-muted-foreground sm:table-cell">{user.name ?? "—"}</td>
                    <td className="px-4 py-3">
                      <span className={clsx(
                        "inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium",
                        user.role === "employer"
                          ? "border-blue-200 bg-blue-50 text-blue-700"
                          : "border-teal-200 bg-teal-50 text-teal-700"
                      )}>
                        {user.role}
                      </span>
                    </td>
                    <td className="hidden px-4 py-3 text-xs text-muted-foreground md:table-cell">
                      {user.createdAt
                        ? formatDistanceToNow(new Date(user.createdAt), { addSuffix: true })
                        : "—"}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-muted-foreground">
                      {user.applicationCount}
                    </td>
                    <td className="hidden px-4 py-3 text-right font-mono text-xs text-muted-foreground sm:table-cell">
                      {user.savedCount}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => handleDelete(user.id)}
                        disabled={pending}
                        title={confirmDelete === user.id ? "Click again to confirm deletion" : "Delete user"}
                        className={clsx(
                          "flex h-7 w-7 items-center justify-center rounded-lg transition-colors disabled:opacity-30 ml-auto",
                          confirmDelete === user.id
                            ? "bg-destructive text-destructive-foreground"
                            : "text-muted-foreground hover:bg-muted hover:text-destructive"
                        )}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </motion.tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-16 text-center text-sm text-muted-foreground">
                      No users match the current filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}

// ── Companies tab ──────────────────────────────────────────────────────────────

function CompaniesTab({ companies: allCompanies }: { companies: AdminCompany[] }) {
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ name: "", logoUrl: "", description: "", headquarters: "" });
  const [pending, startTransition] = useTransition();

  const filtered = useMemo(() => {
    if (!search.trim()) return allCompanies;
    const q = search.toLowerCase();
    return allCompanies.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.headquarters?.toLowerCase().includes(q)
    );
  }, [allCompanies, search]);

  function openEdit(company: AdminCompany) {
    setEditingId(company.id);
    setEditForm({
      name: company.name,
      logoUrl: company.logoUrl ?? "",
      description: company.description ?? "",
      headquarters: company.headquarters ?? "",
    });
  }

  function closeEdit() {
    setEditingId(null);
  }

  function handleSave(companyId: string) {
    if (!editForm.name.trim()) return;
    const data = {
      name: editForm.name.trim(),
      logoUrl: editForm.logoUrl.trim() || null,
      description: editForm.description.trim() || null,
      headquarters: editForm.headquarters.trim() || null,
    };
    closeEdit();
    startTransition(async () => {
      await adminUpdateCompany(companyId, data);
    });
  }

  function handleToggleFeatured(companyId: string, current: boolean) {
    startTransition(async () => {
      await adminToggleCompanyFeatured(companyId, !current);
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-0 flex-1 sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search companies…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-border bg-background py-2 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <span className="ml-auto text-sm text-muted-foreground">
          {filtered.length.toLocaleString()} compan{filtered.length !== 1 ? "ies" : "y"}
        </span>
      </div>

      <div className="space-y-2">
        {filtered.map((company, index) => (
          <motion.div
            key={company.id}
            className="overflow-hidden rounded-2xl border border-border bg-card"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              ...ADMIN_SPRINGS.row,
              delay: index < TABLE_ROW_CFG.maxAnimated ? index * TABLE_ROW_CFG.stagger : 0,
            }}
          >
            {/* Row */}
            <div className="flex items-center gap-4 px-5 py-4">
              {company.logoUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={company.logoUrl}
                  alt={company.name}
                  className="h-8 w-8 shrink-0 rounded-lg object-contain"
                />
              )}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-foreground">{company.name}</span>
                  {company.isFeatured && (
                    <Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />
                  )}
                  {company.headquarters && (
                    <span className="text-xs text-muted-foreground">{company.headquarters}</span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  {company.activeJobCount} active job{company.activeJobCount !== 1 ? "s" : ""}
                  {company.sizeRange ? ` · ${company.sizeRange} employees` : ""}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  onClick={() => handleToggleFeatured(company.id, !!company.isFeatured)}
                  disabled={pending}
                  title={company.isFeatured ? "Remove from featured" : "Feature this company"}
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted disabled:opacity-30"
                >
                  <Star className={clsx("h-4 w-4", company.isFeatured ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/40")} />
                </button>
                <Link
                  href={`/companies/${company.slug}`}
                  target="_blank"
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  title="View company page"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
                <button
                  onClick={() => editingId === company.id ? closeEdit() : openEdit(company)}
                  disabled={pending}
                  className={clsx(
                    "rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-30",
                    editingId === company.id
                      ? "border-primary/30 bg-primary/5 text-primary"
                      : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  {editingId === company.id ? "Cancel" : "Edit"}
                </button>
              </div>
            </div>

            {/* Inline edit form */}
            <AnimatePresence>
              {editingId === company.id && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <div className="border-t border-border bg-muted/20 px-5 py-5 space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-muted-foreground uppercase tracking-widest">
                          Name *
                        </label>
                        <input
                          type="text"
                          value={editForm.name}
                          onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-muted-foreground uppercase tracking-widest">
                          Headquarters
                        </label>
                        <input
                          type="text"
                          value={editForm.headquarters}
                          onChange={(e) => setEditForm((f) => ({ ...f, headquarters: e.target.value }))}
                          placeholder="e.g. Boston, MA"
                          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-muted-foreground uppercase tracking-widest">
                        Logo URL
                      </label>
                      <input
                        type="url"
                        value={editForm.logoUrl}
                        onChange={(e) => setEditForm((f) => ({ ...f, logoUrl: e.target.value }))}
                        placeholder="https://…"
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-muted-foreground uppercase tracking-widest">
                        Description
                      </label>
                      <textarea
                        rows={3}
                        value={editForm.description}
                        onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))}
                        className="w-full resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleSave(company.id)}
                        disabled={!editForm.name.trim() || pending}
                        className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-40"
                      >
                        Save Changes
                      </button>
                      <button
                        onClick={closeEdit}
                        className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        ))}

        {filtered.length === 0 && (
          <div className="rounded-2xl border border-border bg-card px-4 py-16 text-center text-sm text-muted-foreground">
            No companies match the search.
          </div>
        )}
      </div>
    </div>
  );
}

// ── Shared helpers ─────────────────────────────────────────────────────────────

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
      {children}
    </h2>
  );
}

function StatCard({
  icon,
  label,
  value,
  sub,
  accent,
  onClick,
  animDelay = 0,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  sub?: string;
  accent?: "primary" | "warning" | "success";
  onClick?: () => void;
  animDelay?: number;
}) {
  const motionVal = useMotionValue(0);
  const springVal = useSpring(motionVal, ADMIN_SPRINGS.number);
  const displayVal = useTransform(springVal, (v) => Math.round(v).toLocaleString());

  useEffect(() => {
    const timer = setTimeout(() => {
      motionVal.set(value);
    }, (animDelay + 0.1) * 1000);
    return () => clearTimeout(timer);
  }, [value, motionVal, animDelay]);

  const containerClass = accent
    ? {
        primary: "border-primary/20 bg-primary/5",
        warning: "border-orange-200 bg-orange-50 cursor-pointer hover:bg-orange-100/80",
        success: "border-green-200 bg-green-50",
      }[accent]
    : "border-border bg-card";

  const valueClass = accent
    ? {
        primary: "text-primary",
        warning: "text-orange-700",
        success: "text-green-700",
      }[accent]
    : "text-foreground";

  const iconClass = accent
    ? {
        primary: "text-primary/60",
        warning: "text-orange-500",
        success: "text-green-500",
      }[accent]
    : "text-muted-foreground/60";

  return (
    <motion.div
      className={`rounded-2xl border p-5 transition-colors ${containerClass}`}
      onClick={onClick}
      role={onClick ? "button" : undefined}
      initial={{ opacity: 0, y: STAT_CARD_CFG.offsetY }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...ADMIN_SPRINGS.card, delay: animDelay }}
    >
      <div className="mb-3 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          {label}
        </span>
        <span className={iconClass}>{icon}</span>
      </div>
      <motion.div className={`text-3xl font-bold tabular-nums ${valueClass}`}>
        {displayVal}
      </motion.div>
      {sub && <div className="mt-1 text-xs text-muted-foreground">{sub}</div>}
    </motion.div>
  );
}

function ActionButton({
  onClick,
  loading,
  icon,
  label,
  loadingLabel,
  variant,
}: {
  onClick: () => void;
  loading: boolean;
  icon: React.ReactNode;
  label: string;
  loadingLabel: string;
  variant: "primary" | "secondary";
}) {
  const cls =
    variant === "primary"
      ? "bg-primary text-primary-foreground hover:bg-primary/90"
      : "border border-border bg-card text-foreground hover:bg-muted";

  return (
    <motion.button
      onClick={onClick}
      disabled={loading}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.97 }}
      transition={{ type: "spring", stiffness: 500, damping: 30 }}
      className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-colors disabled:opacity-50 ${cls}`}
    >
      {loading ? (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      ) : (
        icon
      )}
      {loading ? loadingLabel : label}
    </motion.button>
  );
}

function ErrorBanner({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-4 rounded-xl border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
      {children}
    </div>
  );
}

function MiniStat({
  value,
  label,
  color,
}: {
  value: number;
  label: string;
  color?: "green";
}) {
  const cls = color === "green" ? "border-green-200 bg-green-50" : "border-border bg-muted/30";
  const valCls = color === "green" ? "text-green-700" : "text-foreground";
  const lblCls = color === "green" ? "text-green-600" : "text-muted-foreground";

  return (
    <div className={`rounded-xl border px-5 py-3 text-center ${cls}`}>
      <div className={`text-2xl font-bold tabular-nums ${valCls}`}>{value}</div>
      <div className={`text-xs font-medium ${lblCls}`}>{label}</div>
    </div>
  );
}

function DetailField({
  label,
  value,
  capitalize,
}: {
  label: string;
  value: string;
  capitalize?: boolean;
}) {
  return (
    <div>
      <p className="mb-0.5 text-[10px] font-semibold uppercase tracking-widest text-orange-600">
        {label}
      </p>
      <p className={`text-sm text-foreground ${capitalize ? "capitalize" : ""}`}>{value}</p>
    </div>
  );
}

function SyncResultCards({ data }: { data: Record<string, unknown> }) {
  const totals = data.totals as
    | { added: number; updated: number; deactivated: number }
    | undefined;
  const durationMs = data.durationMs as number | undefined;

  return (
    <div className="mt-4 space-y-3">
      {totals && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <MiniStat value={totals.added} label="Added" color="green" />
          <div className="rounded-xl border border-blue-200 bg-blue-50 px-5 py-3 text-center">
            <div className="text-2xl font-bold tabular-nums text-blue-700">{totals.updated}</div>
            <div className="text-xs font-medium text-blue-600">Updated</div>
          </div>
          <div className="rounded-xl border border-orange-200 bg-orange-50 px-5 py-3 text-center">
            <div className="text-2xl font-bold tabular-nums text-orange-700">{totals.deactivated}</div>
            <div className="text-xs font-medium text-orange-600">Deactivated</div>
          </div>
          <div className="rounded-xl border border-teal-200 bg-teal-50 px-5 py-3 text-center">
            <div className="text-2xl font-bold tabular-nums text-teal-700">
              {(data.newCompanies as number) ?? 0}
            </div>
            <div className="text-xs font-medium text-teal-600">New Companies</div>
          </div>
        </div>
      )}
      {durationMs !== undefined && (
        <p className="text-xs text-muted-foreground">
          Completed in {(durationMs / 1000).toFixed(1)}s
        </p>
      )}
    </div>
  );
}
