import { auth } from "@/auth";
import AdminClient from "./AdminClient";
import { getAdminStats, getAdminJobs, getAdminAlerts, getAdminUsers, getAdminCompanies } from "@/lib/queries/admin";
import { getRecentSyncLogs, getLastSyncPerSource } from "@/lib/queries/sync-logs";

export const dynamic = "force-dynamic";

const ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? "anastasia.shpilka06@gmail.com";

export default async function AdminPage() {
  const session = await auth();
  const email = session?.user?.email;

  if (email !== ADMIN_EMAIL) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="mb-2 text-2xl font-bold">Not authorized</h1>
        <p className="text-muted-foreground">
          This page is restricted to site administrators.
        </p>
      </main>
    );
  }

  const [stats, adminJobs, adminAlerts, adminUsers, adminCompanies, syncLogs, lastSyncPerSource] = await Promise.all([
    getAdminStats(),
    getAdminJobs(),
    getAdminAlerts(),
    getAdminUsers(),
    getAdminCompanies(),
    getRecentSyncLogs(40),
    getLastSyncPerSource(),
  ]);

  return (
    <AdminClient
      stats={stats}
      adminJobs={adminJobs}
      adminAlerts={adminAlerts}
      adminUsers={adminUsers}
      adminCompanies={adminCompanies}
      syncLogs={syncLogs}
      lastSyncPerSource={lastSyncPerSource}
    />
  );
}
