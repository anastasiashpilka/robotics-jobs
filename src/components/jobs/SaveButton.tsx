"use client";

import { useOptimistic, useTransition, useRef, useEffect, useState } from "react";
import { Bookmark, BookmarkCheck } from "lucide-react";
import Link from "next/link";
import { toggleSaveJob } from "@/lib/actions/saved-jobs";
import { cn } from "@/lib/utils";

type Props = {
  jobId: string;
  initialSaved: boolean;
  isSignedIn: boolean;
};

export default function SaveButton({ jobId, initialSaved, isSignedIn }: Props) {
  const [optimisticSaved, setOptimisticSaved] = useOptimistic(initialSaved);
  const [, startTransition] = useTransition();
  const [showPopover, setShowPopover] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showPopover) return;
    function handleClick(e: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setShowPopover(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [showPopover]);

  function handleClick(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();

    if (!isSignedIn) {
      setShowPopover((v) => !v);
      return;
    }

    startTransition(async () => {
      setOptimisticSaved(!optimisticSaved);
      await toggleSaveJob(jobId);
    });
  }

  return (
    <div className="relative shrink-0" ref={popoverRef}>
      <button
        onClick={handleClick}
        aria-label={optimisticSaved ? "Unsave job" : "Save job"}
        className={cn(
          "flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-muted",
          optimisticSaved ? "text-teal-600" : "text-muted-foreground hover:text-foreground"
        )}
      >
        {optimisticSaved ? (
          <BookmarkCheck className="h-4 w-4" />
        ) : (
          <Bookmark className="h-4 w-4" />
        )}
      </button>

      {showPopover && (
        <div className="absolute right-0 top-10 z-50 w-48 rounded-xl border border-border bg-card p-3 shadow-lg">
          <p className="text-xs text-muted-foreground">Sign in to save jobs</p>
          <Link
            href="/sign-in"
            className="mt-2 inline-flex w-full items-center justify-center rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Sign in
          </Link>
        </div>
      )}
    </div>
  );
}
