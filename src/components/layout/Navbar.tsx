"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useSession, signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetClose } from "@/components/ui/sheet";
import {
  Menu,
  Bot,
  LogOut,
  User,
  Bookmark,
  Briefcase,
  Building2,
  Bell,
  X,
  ChevronRight,
  BriefcaseBusiness,
  UserCircle,
  PlusCircle,
  LayoutDashboard,
} from "lucide-react";
import { clsx } from "clsx";

const candidateNavLinks = [
  { href: "/jobs", label: "Find Jobs", icon: Briefcase },
  { href: "/companies", label: "Companies", icon: Building2 },
  { href: "/alerts", label: "Job Alerts", icon: Bell },
];

const ADMIN_EMAIL = process.env.NEXT_PUBLIC_ADMIN_EMAIL ?? "";

function UserMenu({
  name,
  email,
  image,
}: {
  name?: string | null;
  email?: string | null;
  image?: string | null;
}) {
  const isAdmin = !!email && !!ADMIN_EMAIL && email === ADMIN_EMAIL;
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-primary transition-colors hover:bg-primary/20"
      >
        {image ? (
          <img src={image} alt={name ?? "User"} className="h-8 w-8 rounded-full object-cover" />
        ) : name ? (
          <span className="text-xs font-semibold uppercase">{name.charAt(0)}</span>
        ) : (
          <User className="h-4 w-4" />
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-10 z-50 w-56 rounded-xl border border-border bg-card shadow-lg">
          <div className="px-3 py-2.5">
            {name && <p className="text-sm font-medium">{name}</p>}
            {email && <p className="truncate text-xs text-muted-foreground">{email}</p>}
          </div>
          <div className="h-px bg-border" />
          {isAdmin ? (
            <>
              <Link
                href="/admin"
                className="flex items-center gap-2 px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <BriefcaseBusiness className="h-4 w-4" />
                Admin Panel
              </Link>
              <Link
                href="/profile"
                className="flex items-center gap-2 px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <UserCircle className="h-4 w-4" />
                My Profile
              </Link>
            </>
          ) : (
            <>
              <div className="py-1">
                <Link
                  href="/saved"
                  className="flex items-center gap-2 px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <Bookmark className="h-4 w-4" />
                  Saved Jobs
                </Link>
                <Link
                  href="/dashboard"
                  className="flex items-center gap-2 px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <BriefcaseBusiness className="h-4 w-4" />
                  My Applications
                </Link>
                <Link
                  href="/profile"
                  className="flex items-center gap-2 px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <UserCircle className="h-4 w-4" />
                  My Profile
                </Link>
              </div>
              <div className="h-px bg-border" />
              <div className="py-1">
                <p className="px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/50">
                  Employer
                </p>
                <Link
                  href="/employer"
                  className="flex items-center gap-2 px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  My Listings
                </Link>
                <Link
                  href="/post-job"
                  className="flex items-center gap-2 px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <PlusCircle className="h-4 w-4" />
                  Post a Job
                </Link>
              </div>
            </>
          )}
          <div className="h-px bg-border" />
          <button
            onClick={() => signOut({ callbackUrl: "/" })}
            className="flex w-full items-center gap-2 px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}

export default function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { data: session, status } = useSession();
  const isLoaded = status !== "loading";
  const isSignedIn = !!session;

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/60 bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex h-16 max-w-screen-2xl items-center justify-between px-6 sm:px-10">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2">
          <Bot className="h-6 w-6 text-primary" />
          <span className="text-xl font-bold tracking-tight">
            <span className="text-primary">Robo</span>
            <span className="text-foreground">Jobs</span>
          </span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-6 md:flex">
          {candidateNavLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={clsx(
                "text-sm font-medium transition-colors hover:text-primary",
                pathname.startsWith(link.href) ? "text-primary" : "text-muted-foreground"
              )}
            >
              {link.label}
            </Link>
          ))}
          <span className="h-4 w-px bg-border/60" />
          <Link
            href="/post-job"
            className={clsx(
              "text-sm font-medium transition-colors hover:text-primary",
              pathname.startsWith("/post-job") ? "text-primary" : "text-muted-foreground"
            )}
          >
            For Employers
          </Link>
        </nav>

        {/* Desktop CTAs */}
        <div className="hidden items-center gap-3 md:flex">
          {isLoaded &&
            (isSignedIn ? (
              <UserMenu
                name={session.user?.name}
                email={session.user?.email}
                image={session.user?.image}
              />
            ) : (
              <>
                <Link
                  href="/sign-in"
                  className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                  Sign In
                </Link>
                <Button size="sm" render={<Link href="/sign-up" />} nativeButton={false}>
                  Get Started
                </Button>
              </>
            ))}
        </div>

        {/* Mobile hamburger */}
        <Sheet open={open} onOpenChange={setOpen}>
          <button
            onClick={() => setOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground md:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <SheetContent side="right" className="w-[min(320px,85vw)] gap-0 p-0" showCloseButton={false}>
            {/* Sheet header */}
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-border/60 px-5">
              <Link href="/" onClick={() => setOpen(false)} className="flex items-center gap-2">
                <Bot className="h-5 w-5 text-primary" />
                <span className="text-lg font-bold tracking-tight">
                  <span className="text-primary">Robo</span>
                  <span className="text-foreground">Jobs</span>
                </span>
              </Link>
              <SheetClose
                render={
                  <button className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground" />
                }
              >
                <X className="h-4 w-4" />
                <span className="sr-only">Close</span>
              </SheetClose>
            </div>

            {/* Nav links */}
            <nav className="flex flex-col gap-0.5 p-3">
              {candidateNavLinks.map((link) => {
                const Icon = link.icon;
                const active = pathname.startsWith(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setOpen(false)}
                    className={clsx(
                      "group flex min-h-[52px] items-center justify-between rounded-xl px-4 text-sm font-medium transition-colors",
                      active
                        ? "bg-primary/10 text-primary"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={clsx("h-4 w-4 shrink-0", active ? "text-primary" : "text-muted-foreground group-hover:text-foreground")} />
                      {link.label}
                    </div>
                    <ChevronRight className={clsx("h-3.5 w-3.5 shrink-0 opacity-0 transition-opacity", active ? "opacity-60" : "group-hover:opacity-40")} />
                  </Link>
                );
              })}
              <div className="my-1.5 h-px bg-border/60" />
              {(() => {
                const active = pathname.startsWith("/post-job");
                return (
                  <Link
                    href="/post-job"
                    onClick={() => setOpen(false)}
                    className={clsx(
                      "group flex min-h-[52px] items-center justify-between rounded-xl px-4 text-sm font-medium transition-colors",
                      active
                        ? "bg-primary/10 text-primary"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <PlusCircle className={clsx("h-4 w-4 shrink-0", active ? "text-primary" : "text-muted-foreground group-hover:text-foreground")} />
                      For Employers
                    </div>
                    <ChevronRight className={clsx("h-3.5 w-3.5 shrink-0 opacity-0 transition-opacity", active ? "opacity-60" : "group-hover:opacity-40")} />
                  </Link>
                );
              })()}
            </nav>

            {/* Auth section — pinned to bottom */}
            <div className="mt-auto border-t border-border/60 p-4">
              {isLoaded &&
                (isSignedIn ? (
                  <div className="space-y-0.5">
                    <div className="mb-2 px-3">
                      <p className="text-xs font-medium text-foreground">
                        {session.user?.name ?? "Account"}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {session.user?.email}
                      </p>
                    </div>
                    {session.user?.email === ADMIN_EMAIL ? (
                      <>
                        <Link
                          href="/admin"
                          onClick={() => setOpen(false)}
                          className="flex min-h-[44px] items-center gap-2.5 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        >
                          <BriefcaseBusiness className="h-4 w-4 shrink-0" />
                          Admin Panel
                        </Link>
                        <Link
                          href="/profile"
                          onClick={() => setOpen(false)}
                          className="flex min-h-[44px] items-center gap-2.5 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        >
                          <UserCircle className="h-4 w-4 shrink-0" />
                          My Profile
                        </Link>
                      </>
                    ) : (
                      <>
                        <Link
                          href="/saved"
                          onClick={() => setOpen(false)}
                          className="flex min-h-[44px] items-center gap-2.5 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        >
                          <Bookmark className="h-4 w-4 shrink-0" />
                          Saved Jobs
                        </Link>
                        <Link
                          href="/dashboard"
                          onClick={() => setOpen(false)}
                          className="flex min-h-[44px] items-center gap-2.5 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        >
                          <BriefcaseBusiness className="h-4 w-4 shrink-0" />
                          My Applications
                        </Link>
                        <Link
                          href="/profile"
                          onClick={() => setOpen(false)}
                          className="flex min-h-[44px] items-center gap-2.5 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        >
                          <UserCircle className="h-4 w-4 shrink-0" />
                          My Profile
                        </Link>
                        <div className="my-1 mx-1 h-px bg-border/60" />
                        <p className="px-3 pb-0.5 pt-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/50">
                          Employer
                        </p>
                        <Link
                          href="/employer"
                          onClick={() => setOpen(false)}
                          className="flex min-h-[44px] items-center gap-2.5 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        >
                          <LayoutDashboard className="h-4 w-4 shrink-0" />
                          My Listings
                        </Link>
                        <Link
                          href="/post-job"
                          onClick={() => setOpen(false)}
                          className="flex min-h-[44px] items-center gap-2.5 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        >
                          <PlusCircle className="h-4 w-4 shrink-0" />
                          Post a Job
                        </Link>
                      </>
                    )}
                    <div className="my-1 h-px bg-border/60" />
                    <button
                      onClick={() => {
                        setOpen(false);
                        signOut({ callbackUrl: "/" });
                      }}
                      className="flex w-full min-h-[44px] items-center gap-2.5 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                      <LogOut className="h-4 w-4 shrink-0" />
                      Sign out
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    <Link
                      href="/sign-in"
                      onClick={() => setOpen(false)}
                      className="flex min-h-[44px] items-center justify-center rounded-xl border border-border text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                      Sign In
                    </Link>
                    <Button render={<Link href="/sign-up" onClick={() => setOpen(false)} />} nativeButton={false}>
                      Get Started
                    </Button>
                  </div>
                ))}
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
