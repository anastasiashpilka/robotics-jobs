import Link from "next/link";
import {
  Code2,
  Settings,
  Eye,
  Brain,
  FlaskConical,
  Cpu,
  Building2,
  GraduationCap,
} from "lucide-react";
import { SectionLink } from "@/components/ui/section-link";
import { getHomepageCategoryCounts } from "@/lib/queries/jobs";

const CATEGORIES = [
  {
    label: "Software Engineering",
    description: "ROS, middleware, real-time systems",
    icon: Code2,
    key: "software",
    href: "/jobs?category=software",
  },
  {
    label: "Hardware / Mechanical",
    description: "Actuators, mechanisms, prototyping",
    icon: Settings,
    key: "hardware",
    href: "/jobs?category=hardware",
  },
  {
    label: "Computer Vision",
    description: "Perception, object detection, depth",
    icon: Eye,
    key: "vision",
    href: "/jobs?tags=Computer+Vision",
  },
  {
    label: "Machine Learning / AI",
    description: "Deep learning, reinforcement learning",
    icon: Brain,
    key: "ml",
    href: "/jobs?tags=Machine+Learning",
  },
  {
    label: "Research",
    description: "Robotics research and PhD roles",
    icon: FlaskConical,
    key: "research",
    href: "/jobs?category=research",
  },
  {
    label: "Embedded Systems",
    description: "Firmware, microcontrollers, RTOS",
    icon: Cpu,
    key: "embedded",
    href: "/jobs?tags=Embedded+Systems",
  },
  {
    label: "Operations",
    description: "Program management, supply chain",
    icon: Building2,
    key: "operations",
    href: "/jobs?category=operations",
  },
  {
    label: "Internships",
    description: "Student and new-grad opportunities",
    icon: GraduationCap,
    key: "internships",
    href: "/jobs?employmentType=internship",
  },
] as const;

export default async function CategoryGrid() {
  const counts = await getHomepageCategoryCounts();

  const visible = CATEGORIES.filter(({ key }) => (counts[key] ?? 0) > 0);
  if (visible.length === 0) return null;

  return (
    <section className="border-y border-border/50 bg-muted/40 py-16">
      <div className="mx-auto max-w-screen-2xl px-6 sm:px-10">
        <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-heading text-2xl font-bold sm:text-3xl">Explore by Category</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Find roles that match your expertise
            </p>
          </div>
          <SectionLink href="/jobs">View all</SectionLink>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:gap-6">
          {visible.map(({ label, description, icon: Icon, key, href }) => {
            const count = counts[key] ?? 0;
            return (
              <Link key={key} href={href} className="group">
                <div className="flex h-full flex-col gap-3 rounded-xl border border-border bg-card p-6 transition-all duration-200 group-hover:-translate-y-1 group-hover:border-primary/40 group-hover:bg-card group-hover:shadow-lg group-hover:shadow-primary/5">
                  <div className="inline-flex w-fit rounded-xl border border-border bg-muted p-2.5 transition-colors duration-200 group-hover:border-primary/30 group-hover:bg-primary/10">
                    <Icon className="h-5 w-5 text-muted-foreground transition-colors duration-200 group-hover:text-primary" />
                  </div>
                  <div>
                    <p className="text-base font-semibold leading-tight">{label}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {description}
                    </p>
                    <p className="mt-3 font-mono text-sm font-semibold text-primary">
                      {count.toLocaleString()} open
                    </p>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
