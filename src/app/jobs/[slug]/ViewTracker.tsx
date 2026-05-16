"use client";

import { useEffect } from "react";

export default function ViewTracker({ jobId }: { jobId: string }) {
  useEffect(() => {
    fetch(`/api/jobs/${jobId}/view`, { method: "POST" });
  }, [jobId]);

  return null;
}
