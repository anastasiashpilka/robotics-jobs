import Link from "next/link";
import { StaggerChildren, StaggerItem } from "@/components/ui/fade-in";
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
  if (visible.length === 0) {
    return (
      <section className="border-y border-border/50 bg-muted/40 py-16">
        <div className="mx-auto max-w-screen-2xl px-6 sm:px-10">
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <p className="text-sm text-muted-foreground">Categories will appear as jobs are added.</p>
            <Link href="/jobs" className="text-sm font-medium text-primary hover:underline">Browse all open roles →</Link>
          </div>
        </div>
      </section>
    );
  }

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
        <StaggerChildren className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:gap-6" staggerDelay={0.06}>
          {visible.map(({ label, description, icon: Icon, key, href }) => {
            const count = counts[key] ?? 0;
            return (
              <StaggerItem key={key}>
                <Link href={href} className="group block h-full">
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
              </StaggerItem>
            );
          })}
        </StaggerChildren>
      </div>
    </section>
  );
}
