import { redirect } from "next/navigation";
import { auth } from "@/auth";

const ADMIN_EMAIL = process.env.NEXT_PUBLIC_ADMIN_EMAIL ?? "";

export default async function AuthRedirectPage() {
  const session = await auth();
  if (!session?.user) redirect("/sign-in");
  if (ADMIN_EMAIL && session.user.email === ADMIN_EMAIL) redirect("/admin");
  redirect("/jobs");
}
