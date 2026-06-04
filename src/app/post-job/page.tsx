import type { Metadata } from "next";
import PostJobWizard from "./PostJobWizard";

export const metadata: Metadata = {
  title: "Post a Job",
  description:
    "Submit a robotics job listing to reach engineers with ROS2, C++, Python, computer vision, and SLAM expertise. Free listings go live within 24 hours.",
};

export default function PostJobPage() {
  return <PostJobWizard />;
}
