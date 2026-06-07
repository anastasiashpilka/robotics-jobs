import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getJobsByEmployer } from "@/lib/queries/jobs";
import EmployerDashboard from "./EmployerDashboard";

export const metadata: Metadata = {
  title: "My Jobs — RoboJobs",
};

export default async function EmployerPage() {
  const session = await auth();

  if (!session?.user?.id) redirect("/sign-in?callbackUrl=/employer");

  const jobs = await getJobsByEmployer(session.user.id);

  return <EmployerDashboard jobs={jobs} />;
}
