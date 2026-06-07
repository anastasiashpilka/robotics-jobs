"use client";

import { useState, useEffect } from "react";
import { Bell, BellOff } from "lucide-react";

export default function FollowCompanyButton({ companyId }: { companyId: string }) {
  const [following, setFollowing] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetch(`/api/companies/${companyId}/follow`)
      .then((r) => r.json())
      .then((data) => {
        setFollowing(data.following ?? false);
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
  }, [companyId]);

  async function toggle() {
    const next = !following;
    setFollowing(next);
    const res = await fetch(`/api/companies/${companyId}/follow`, {
      method: next ? "POST" : "DELETE",
    });
    if (!res.ok) {
      setFollowing(!next);
      if (res.status === 401) {
        window.location.href = "/sign-in";
      }
    }
  }

  if (!loaded) return null;

  return (
    <button
      onClick={toggle}
      className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-sm font-medium transition-colors ${
        following
          ? "border-primary/30 bg-primary/10 text-primary hover:bg-primary/20"
          : "border-border text-muted-foreground hover:bg-muted hover:text-foreground"
      }`}
    >
      {following ? (
        <>
          <BellOff className="h-4 w-4" />
          Following
        </>
      ) : (
        <>
          <Bell className="h-4 w-4" />
          Follow
        </>
      )}
    </button>
  );
}
