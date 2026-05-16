import { auth } from "@/auth";
import AdminClient from "./AdminClient";

const ADMIN_EMAIL = "archiolidius@gmail.com";

export default async function AdminPage() {
  const session = await auth();
  const email = session?.user?.email;

  if (email !== ADMIN_EMAIL) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="mb-2 text-2xl font-bold">Not authorized</h1>
        <p className="text-muted-foreground">This page is restricted to site administrators.</p>
      </main>
    );
  }

  return <AdminClient />;
}
