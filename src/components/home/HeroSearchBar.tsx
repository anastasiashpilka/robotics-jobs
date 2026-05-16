"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Search, MapPin, ArrowRight } from "lucide-react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const CHIPS = [
  { label: "ROS2 Engineer", href: "/jobs?query=ROS2" },
  { label: "Computer Vision", href: "/jobs?tags=Computer+Vision" },
  { label: "SLAM", href: "/jobs?tags=SLAM" },
  { label: "Motion Planning", href: "/jobs?tags=Motion+Planning" },
  { label: "Machine Learning", href: "/jobs?tags=Machine+Learning" },
  { label: "Embedded Systems", href: "/jobs?tags=Embedded+Systems" },
  { label: "Simulation Engineer", href: "/jobs?query=Simulation" },
];

export default function HeroSearchBar() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!query && !location) return;
    const params = new URLSearchParams();
    if (query) params.set("query", query);
    if (location) params.set("location", location);
    router.push(`/jobs?${params.toString()}`);
  }

  return (
    <div className="w-full max-w-2xl">
      <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Job title, skills, or company"
            placeholder="Job title, skills, or company"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="relative flex-1">
          <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Location"
            placeholder="Location (optional)"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="pl-9"
          />
        </div>
        <Button type="submit" className="gap-1.5">
          Search Jobs <ArrowRight className="h-4 w-4" />
        </Button>
      </form>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted-foreground">Popular:</span>
        {CHIPS.map((chip) => (
          <Link
            key={chip.label}
            href={chip.href}
            className="rounded-full border border-border bg-muted px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
          >
            {chip.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
