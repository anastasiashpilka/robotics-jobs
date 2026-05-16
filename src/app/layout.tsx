import type { Metadata } from "next";
import { Geist, Syne } from "next/font/google";
import "./globals.css";
import { Analytics } from "@vercel/analytics/next";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import QueryProvider from "@/components/layout/QueryProvider";
import BackToTop from "@/components/ui/back-to-top";

const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
});

const syne = Syne({
  variable: "--font-syne",
  subsets: ["latin"],
  weight: ["700", "800"],
});

export const metadata: Metadata = {
  title: {
    default: "RoboJobs — Robotics Industry Job Board",
    template: "%s | RoboJobs",
  },
  description:
    "Find jobs at the world's leading robotics companies. Browse roles in software, hardware, computer vision, ML, and more.",
  keywords: ["robotics jobs", "ROS engineer", "robotics career", "robot software engineer"],
  openGraph: {
    siteName: "RoboJobs",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${geist.variable} ${syne.variable} h-full antialiased dark`}>
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <QueryProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
          <BackToTop />
        </QueryProvider>
        <Analytics />
      </body>
    </html>
  );
}
