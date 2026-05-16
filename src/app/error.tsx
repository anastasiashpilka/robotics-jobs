"use client";

import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-32 text-center">
      <p className="text-6xl font-bold text-zinc-700">500</p>
      <h1 className="mt-4 text-2xl font-semibold text-zinc-100">
        Something went wrong
      </h1>
      <p className="mt-2 text-zinc-400">
        An unexpected error occurred. Try again or come back later.
      </p>
      <div className="mt-8 flex gap-4">
        <button
          onClick={reset}
          className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 transition-colors"
        >
          Try again
        </button>
        <a
          href="/jobs"
          className="rounded-lg border border-zinc-700 px-5 py-2.5 text-sm font-semibold text-zinc-300 hover:border-zinc-500 transition-colors"
        >
          Browse jobs
        </a>
      </div>
    </div>
  );
}
