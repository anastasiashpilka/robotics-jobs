import type { Metadata } from "next";
import HeroSection from "@/components/home/HeroSection";
import CompanyStrip from "@/components/home/CompanyStrip";
import CategoryGrid from "@/components/home/CategoryGrid";
import FeaturedJobs from "@/components/home/FeaturedJobs";
import DualCTA from "@/components/home/DualCTA";
import { FadeIn } from "@/components/ui/fade-in";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "RoboJobs — Find your next robotics job",
  description:
    "Browse open positions at leading robotics companies. Filter by role, skills, location, and more.",
};

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <FadeIn>
        <CategoryGrid />
      </FadeIn>
      <FadeIn delay={0.05}>
        <FeaturedJobs />
      </FadeIn>
      <FadeIn delay={0.05}>
        <CompanyStrip />
      </FadeIn>
      <FadeIn delay={0.05}>
        <DualCTA />
      </FadeIn>
    </>
  );
}
